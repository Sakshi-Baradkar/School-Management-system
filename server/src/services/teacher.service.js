const { Op } = require('sequelize')
const { sequelize, Teacher, Homework } = require('../models')
const ApiError = require('../utils/ApiError')
const { generateEmployeeId } = require('../utils/codeGenerator')
const { parsePagination } = require('../utils/pagination')
const { todayISO } = require('../utils/serializers')

async function listTeachers({ q, subject, page, limit }) {
  const paging = parsePagination({ page, limit })
  const conditions = []

  if (subject && String(subject).trim()) {
    conditions.push({ subject: String(subject).trim() })
  }
  if (q && String(q).trim()) {
    const pattern = `%${String(q).trim()}%`
    conditions.push({
      [Op.or]: [
        { name: { [Op.like]: pattern } },
        { employeeId: { [Op.like]: pattern } },
        { email: { [Op.like]: pattern } },
      ],
    })
  }

  const filter = conditions.length > 0 ? { [Op.and]: conditions } : {}

  const { rows, count } = await Teacher.findAndCountAll({
    where: filter,
    order: [
      ['joinedOn', 'DESC'],
      ['id', 'DESC'],
    ],
    limit: paging.limit,
    offset: paging.offset,
  })

  return {
    data: rows,
    total: count,
    page: paging.page,
    limit: paging.limit,
    totalPages: Math.max(1, Math.ceil(count / paging.limit)),
  }
}

async function getTeacherById(id) {
  const teacher = await Teacher.findByPk(id)
  if (!teacher) {
    throw new ApiError(404, 'Teacher not found.')
  }
  return teacher
}

async function createTeacher(payload) {
  const duplicateEmail = await Teacher.findOne({ where: { email: payload.email } })
  if (duplicateEmail) {
    throw new ApiError(409, 'A teacher with this email address already exists.', {
      email: 'Email address is already registered.',
    })
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await sequelize.transaction(async (t) => {
        const employeeId = await generateEmployeeId(Teacher, t)
        return Teacher.create(
          {
            ...payload,
            employeeId,
            joinedOn: payload.joinedOn || todayISO(),
          },
          { transaction: t },
        )
      })
    } catch (err) {
      if (err.name === 'SequelizeUniqueConstraintError' && attempt < 2) {
        continue
      }
      throw err
    }
  }
}

async function updateTeacher(id, payload) {
  const teacher = await getTeacherById(id)

  const duplicateEmail = await Teacher.findOne({
    where: {
      email: payload.email,
      id: { [Op.ne]: id },
    },
  })
  if (duplicateEmail) {
    throw new ApiError(409, 'Another teacher is already using this email address.', {
      email: 'Email address is already registered.',
    })
  }

  await teacher.update({
    name: payload.name,
    email: payload.email,
    mobile: payload.mobile,
    subject: payload.subject,
    ...(payload.joinedOn !== undefined ? { joinedOn: payload.joinedOn } : {}),
  })

  return teacher
}

async function deleteTeacher(id) {
  await sequelize.transaction(async (t) => {
    const teacher = await Teacher.findByPk(id, { transaction: t })
    if (!teacher) {
      throw new ApiError(404, 'Teacher not found.')
    }

    const assignedHomeworkCount = await Homework.count({
      where: { teacherId: id },
      transaction: t,
    })

    if (assignedHomeworkCount > 0) {
      throw new ApiError(
        409,
        `Cannot delete teacher because ${assignedHomeworkCount} homework assignment(s) are associated with this teacher. Reassign or delete those homework records first.`,
      )
    }

    await teacher.destroy({ transaction: t })
  })
}

module.exports = {
  listTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  deleteTeacher,
}
