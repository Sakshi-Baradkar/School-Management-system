const { Op } = require('sequelize')

async function generateAdmissionNo(Student, transaction) {
  const year = new Date().getFullYear()
  const prefix = `GPS-${year}-`
  const existing = await Student.findAll({
    attributes: ['admissionNo'],
    where: {
      admissionNo: {
        [Op.like]: `${prefix}%`,
      },
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  })

  let maxNum = 0
  for (const row of existing) {
    const suffix = row.admissionNo.slice(prefix.length)
    const parsed = Number.parseInt(suffix, 10)
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed
    }
  }

  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`
}

async function generateEmployeeId(Teacher, transaction) {
  const prefix = 'EMP-'
  const existing = await Teacher.findAll({
    attributes: ['employeeId'],
    where: {
      employeeId: {
        [Op.like]: `${prefix}%`,
      },
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
  })

  let maxNum = 1000
  for (const row of existing) {
    const suffix = row.employeeId.slice(prefix.length)
    const parsed = Number.parseInt(suffix, 10)
    if (Number.isFinite(parsed) && parsed > maxNum) {
      maxNum = parsed
    }
  }

  return `${prefix}${maxNum + 1}`
}

module.exports = {
  generateAdmissionNo,
  generateEmployeeId,
}
