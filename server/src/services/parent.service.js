const fs = require('fs')
const { Op } = require('sequelize')
const { Homework, HomeworkAttachment, Teacher } = require('../models')
const ApiError = require('../utils/ApiError')
const { parsePagination } = require('../utils/pagination')
const { serializeHomework } = require('../utils/serializers')
const { resolveUploadPath } = require('../middlewares/upload.middleware')

const PARENT_INCLUDE = [
  { model: Teacher, as: 'teacher', attributes: ['id', 'employeeId', 'name', 'subject'] },
  { model: HomeworkAttachment, as: 'attachments' },
]

async function listPublishedHomework({ q, className, subject, page, limit }) {
  const paging = parsePagination({ page, limit })
  const conditions = [{ status: 'published' }]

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
        { subject: { [Op.like]: pattern } },
      ],
    })
  }

  const { rows, count } = await Homework.findAndCountAll({
    where: { [Op.and]: conditions },
    include: PARENT_INCLUDE,
    distinct: true,
    order: [
      ['dueDate', 'ASC'],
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

async function getPublishedHomeworkById(id) {
  const hw = await Homework.findOne({
    where: { id, status: 'published' },
    include: PARENT_INCLUDE,
  })
  if (!hw) {
    throw new ApiError(404, 'Published homework not found.')
  }
  return serializeHomework(hw)
}

async function getPublishedAttachmentForStream(attachmentId) {
  const attachment = await HomeworkAttachment.findByPk(attachmentId, {
    include: [
      {
        model: Homework,
        as: 'homework',
        attributes: ['id', 'status'],
      },
    ],
  })

  if (!attachment || !attachment.homework || attachment.homework.status !== 'published') {
    throw new ApiError(404, 'Attachment not found.')
  }

  const fullPath = resolveUploadPath(attachment.filePath)
  if (!fs.existsSync(fullPath)) {
    throw new ApiError(404, 'Attachment file is missing on server.')
  }

  const stats = fs.statSync(fullPath)
  return {
    attachment,
    fullPath,
    size: stats.size,
  }
}

module.exports = {
  listPublishedHomework,
  getPublishedHomeworkById,
  getPublishedAttachmentForStream,
}
