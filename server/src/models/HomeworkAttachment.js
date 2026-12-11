const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const HomeworkAttachment = sequelize.define(
    'HomeworkAttachment',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      homeworkId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      originalName: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      storedName: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      mimeType: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      kind: {
        type: DataTypes.ENUM('pdf', 'image', 'video'),
        allowNull: false,
      },
      sizeBytes: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      filePath: {
        type: DataTypes.STRING(500),
        allowNull: false,
      },
    },
    {
      tableName: 'homework_attachments',
      timestamps: true,
    },
  )

  return HomeworkAttachment
}
