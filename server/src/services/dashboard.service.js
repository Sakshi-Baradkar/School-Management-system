const { fn, col } = require('sequelize')
const { Student, Teacher, Homework, HomeworkAttachment } = require('../models')
const { serializeHomework } = require('../utils/serializers')

function getMondayKey(dateValue) {
  const dt = new Date(dateValue)
  if (Number.isNaN(dt.getTime())) return null
  const utc = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()))
  const day = utc.getUTCDay()
  const diffToMonday = day === 0 ? -6 : 1 - day
  utc.setUTCDate(utc.getUTCDate() + diffToMonday)
  return utc.toISOString().slice(0, 10)
}

function formatWeekLabel(isoDate) {
  const dt = new Date(`${isoDate}T00:00:00Z`)
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

async function getSummary() {
  const [
    totalStudents,
    totalTeachers,
    totalHomework,
    publishedHomeworkCount,
    draftHomeworkCount,
    recentStudents,
    recentHomeworkRows,
    classGroups,
    homeworkDates,
  ] = await Promise.all([
    Student.count(),
    Teacher.count(),
    Homework.count(),
    Homework.count({ where: { status: 'published' } }),
    Homework.count({ where: { status: 'draft' } }),
    Student.findAll({
      order: [
        ['admittedOn', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: 5,
    }),
    Homework.findAll({
      include: [
        { model: Teacher, as: 'teacher', attributes: ['id', 'employeeId', 'name', 'subject'] },
        { model: HomeworkAttachment, as: 'attachments' },
      ],
      order: [
        ['createdAt', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: 5,
    }),
    Student.findAll({
      attributes: ['className', [fn('COUNT', col('id')), 'count']],
      group: ['className'],
      order: [['className', 'ASC']],
      raw: true,
    }),
    Homework.findAll({
      attributes: ['createdAt'],
      order: [['createdAt', 'ASC']],
      raw: true,
    }),
  ])

  const studentDistributionByClass = classGroups.map((row) => ({
    className: row.className,
    count: Number(row.count),
  }))

  const weekMap = new Map()
  for (const row of homeworkDates) {
    const key = getMondayKey(row.createdAt)
    if (!key) continue
    weekMap.set(key, (weekMap.get(key) || 0) + 1)
  }

  const homeworkDistributionByWeek = Array.from(weekMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([weekStart, count]) => ({
      weekStart,
      label: formatWeekLabel(weekStart),
      count,
    }))

  return {
    totalStudents,
    totalTeachers,
    totalHomework,
    publishedHomeworkCount,
    draftHomeworkCount,
    recentStudents,
    recentHomework: recentHomeworkRows.map(serializeHomework),
    studentDistributionByClass,
    homeworkDistributionByWeek,
  }
}

module.exports = { getSummary }
