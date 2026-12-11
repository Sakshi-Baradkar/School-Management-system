const { Op, fn, col, where } = require('sequelize')
const { sequelize, Student } = require('../models')
const ApiError = require('../utils/ApiError')
const { generateAdmissionNo } = require('../utils/codeGenerator')
const { parsePagination } = require('../utils/pagination')
const { todayISO } = require('../utils/serializers')

async function listStudents({ q, className, section, page, limit }) {
  const paging = parsePagination({ page, limit })
  const conditions = []

  if (className && String(className).trim()) {
    conditions.push({ className: String(className).trim() })
  }
  if (section && String(section).trim()) {
    conditions.push({ section: String(section).trim() })
  }
  if (q && String(q).trim()) {
    const pattern = `%${String(q).trim()}%`
    conditions.push({
      [Op.or]: [
        { firstName: { [Op.like]: pattern } },
        { lastName: { [Op.like]: pattern } },
        { admissionNo: { [Op.like]: pattern } },
        where(fn('CONCAT', col('firstName'), ' ', col('lastName')), {
          [Op.like]: pattern,
        }),
      ],
    })
  }

  const filter = conditions.length > 0 ? { [Op.and]: conditions } : {}

  const { rows, count } = await Student.findAndCountAll({
    where: filter,
    order: [
      ['admittedOn', 'DESC'],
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

async function getStudentById(id) {
  const student = await Student.findByPk(id)
  if (!student) {
    throw new ApiError(404, 'Student not found.')
  }
  return student
}

async function createStudent(payload) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await sequelize.transaction(async (t) => {
        const admissionNo = await generateAdmissionNo(Student, t)
        return Student.create(
          {
            ...payload,
            admissionNo,
            admittedOn: payload.admittedOn || todayISO(),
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

async function updateStudent(id, payload) {
  const student = await getStudentById(id)
  await student.update({
    firstName: payload.firstName,
    lastName: payload.lastName,
    className: payload.className,
    section: payload.section,
    parentName: payload.parentName,
    parentMobile: payload.parentMobile,
    address: payload.address,
    ...(payload.admittedOn !== undefined ? { admittedOn: payload.admittedOn } : {}),
  })
  return student
}

async function deleteStudent(id) {
  const student = await getStudentById(id)
  await student.destroy()
}

module.exports = {
  listStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
}
