const path = require('path')
const { Op } = require('sequelize')
const { sequelize, Homework, HomeworkAttachment, Teacher } = require('../models')
const ApiError = require('../utils/ApiError')
const { parsePagination } = require('../utils/pagination')
const { serializeHomework, todayISO } = require('../utils/serializers')
const { ALLOWED_TYPES, safeUnlink } = require('../middlewares/upload.middleware')

const HOMEWORK_INCLUDE = [
  { model: Teacher, as: 'teacher', attributes: ['id', 'employeeId', 'name', 'subject'] },
  { model: HomeworkAttachment, as: 'attachments' },
]

async function listHomework({ status, className, subject, q, page, limit }) {
  const paging = parsePagination({ page, limit })
  const conditions = []

  if (status === 'draft' || status === 'published') {
    conditions.push({ status })
  } else if (status === 'overdue') {
    conditions.push({
      status: 'published',
      dueDate: { [Op.lt]: todayISO() },
    })
  }

  if (className && String(className).trim()) {
    conditions.push({ className: String(className).trim() })
  }
  if (subject && String(subject).trim()) {
    conditions.push({ subject: String(subject).trim() })
  }
  if (q && String(q).trim()) {
    const pattern = `%${String(q).trim()}%`
    conditions.push({
      [Op.or]: [
        { title: { [Op.like]: pattern } },
        { description: { [Op.like]: pattern } },
        { '$teacher.name$': { [Op.like]: pattern } },
      ],
    })
  }

  const filter = conditions.length > 0 ? { [Op.and]: conditions } : {}

  const { rows, count } = await Homework.findAndCountAll({
    where: filter,
    include: HOMEWORK_INCLUDE,
    distinct: true,
    subQuery: false,
    order: [
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: paging.limit,
    offset: paging.offset,
  })

  return {
    data: rows.map(serializeHomework),
    total: count,
    page: paging.page,
    limit: paging.limit,
    totalPages: Math.max(1, Math.ceil(count / paging.limit)),
  }
}

async function getHomeworkById(id) {
  const hw = await Homework.findByPk(id, { include: HOMEWORK_INCLUDE })
  if (!hw) {
    throw new ApiError(404, 'Homework not found.')
  }
  return serializeHomework(hw)
}

async function ensureHomeworkExists(id) {
  const hw = await Homework.findByPk(id, { attributes: ['id'] })
  if (!hw) {
    throw new ApiError(404, 'Homework not found.')
  }
  return hw
}

async function createHomework(payload, createdBy) {
  const createdId = await sequelize.transaction(async (t) => {
    const teacher = await Teacher.findByPk(payload.teacherId, { transaction: t })
    if (!teacher) {
      throw new ApiError(400, 'Selected teacher does not exist.', {
        teacherId: 'Teacher not found.',
      })
    }

    const hw = await Homework.create(
      {
        title: payload.title,
        description: payload.description,
        subject: payload.subject,
        className: payload.className,
        dueDate: payload.dueDate,
        status: payload.status,
        teacherId: teacher.id,
        createdBy,
      },
      { transaction: t },
    )
    return hw.id
  })

  return getHomeworkById(createdId)
}

async function updateHomework(id, payload) {
  await sequelize.transaction(async (t) => {
    const hw = await Homework.findByPk(id, { transaction: t })
    if (!hw) {
      throw new ApiError(404, 'Homework not found.')
    }

    const teacher = await Teacher.findByPk(payload.teacherId, { transaction: t })
    if (!teacher) {
      throw new ApiError(400, 'Selected teacher does not exist.', {
        teacherId: 'Teacher not found.',
      })
    }

    await hw.update(
      {
        title: payload.title,
        description: payload.description,
        subject: payload.subject,
        className: payload.className,
        dueDate: payload.dueDate,
        status: payload.status ?? hw.status,
        teacherId: teacher.id,
      },
      { transaction: t },
    )
  })

  return getHomeworkById(id)
}

async function publishHomework(id) {
  const hw = await Homework.findByPk(id)
  if (!hw) {
    throw new ApiError(404, 'Homework not found.')
  }

  if (hw.status !== 'published') {
    await hw.update({ status: 'published' })
  }

  return getHomeworkById(id)
}

async function deleteHomework(id) {
  const filesToCleanup = await sequelize.transaction(async (t) => {
    const hw = await Homework.findByPk(id, {
      include: [{ model: HomeworkAttachment, as: 'attachments' }],
      transaction: t,
    })
    if (!hw) {
      throw new ApiError(404, 'Homework not found.')
    }

    const paths = (hw.attachments || []).map((a) => a.filePath)
    await hw.destroy({ transaction: t })
    return paths
  })

  for (const filePath of filesToCleanup) {
    safeUnlink(filePath)
  }
}

async function addAttachment(homeworkId, file) {
  if (!file) {
    throw new ApiError(400, 'Attachment file is required under field name "file".')
  }

  const relativePath = path.posix.join('homework', file.filename)
  const ext = path.extname(path.basename(file.originalname || '')).toLowerCase()
  const kind = file.attachmentKind || ALLOWED_TYPES[ext]?.kind

  if (!kind) {
    safeUnlink(relativePath)
    throw new ApiError(400, 'Unsupported file type.')
  }

  try {
    await sequelize.transaction(async (t) => {
      const hw = await Homework.findByPk(homeworkId, { transaction: t })
      if (!hw) {
        throw new ApiError(404, 'Homework not found.')
      }

      await HomeworkAttachment.create(
        {
          homeworkId: hw.id,
          originalName: path.basename(file.originalname || file.filename).slice(0, 255),
          storedName: file.filename,
          mimeType: file.mimetype,
          kind,
          sizeBytes: file.size,
          filePath: relativePath,
        },
        { transaction: t },
      )
    })
  } catch (err) {
    safeUnlink(relativePath)
    throw err
  }

  return getHomeworkById(homeworkId)
}

async function deleteAttachment(homeworkId, attachmentId) {
  const filePath = await sequelize.transaction(async (t) => {
    const attachment = await HomeworkAttachment.findOne({
      where: { id: attachmentId, homeworkId },
      transaction: t,
    })
    if (!attachment) {
      throw new ApiError(404, 'Attachment not found for this homework.')
    }

    const pathToRemove = attachment.filePath
    await attachment.destroy({ transaction: t })
    return pathToRemove
  })

  safeUnlink(filePath)
  return getHomeworkById(homeworkId)
}

async function listAssignableTeachers(user) {
  if (!user) {
    throw new ApiError(401, 'Authentication required.')
  }

  if (user.role === 'teacher') {
    const email = String(user.email || '').trim().toLowerCase()
    const matched = email
      ? await Teacher.findOne({
          where: { email },
          attributes: ['id', 'employeeId', 'name', 'subject'],
        })
      : null

    if (!matched) {
      throw new ApiError(
        403,
        'No teacher profile is linked to your account email. Ask an administrator to create a Teacher record with your email before creating homework.',
      )
    }

    return {
      data: [matched],
      selfTeacherId: matched.id,
    }
  }

  const teachers = await Teacher.findAll({
    attributes: ['id', 'employeeId', 'name', 'subject'],
    order: [['name', 'ASC']],
  })

  return { data: teachers, selfTeacherId: null }
}

module.exports = {
  listHomework,
  listAssignableTeachers,
  getHomeworkById,
  ensureHomeworkExists,
  createHomework,
  updateHomework,
  publishHomework,
  deleteHomework,
  addAttachment,
  deleteAttachment,
}
