const sequelize = require('../config/database')

const User = require('./User')(sequelize)
const Student = require('./Student')(sequelize)
const Teacher = require('./Teacher')(sequelize)
const Homework = require('./Homework')(sequelize)
const HomeworkAttachment = require('./HomeworkAttachment')(sequelize)

// Relationships
User.hasMany(Homework, { foreignKey: 'createdBy', as: 'createdHomework' })
Homework.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' })

Teacher.hasMany(Homework, { foreignKey: 'teacherId', as: 'homework' })
Homework.belongsTo(Teacher, { foreignKey: 'teacherId', as: 'teacher' })

Homework.hasMany(HomeworkAttachment, {
  foreignKey: 'homeworkId',
  as: 'attachments',
  onDelete: 'CASCADE',
})
HomeworkAttachment.belongsTo(Homework, {
  foreignKey: 'homeworkId',
  as: 'homework',
})

module.exports = {
  sequelize,
  User,
  Student,
  Teacher,
  Homework,
  HomeworkAttachment,
}
