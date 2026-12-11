const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const Student = sequelize.define(
    'Student',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      admissionNo: {
        type: DataTypes.STRING(32),
        allowNull: false,
        unique: true,
      },
      firstName: {
        type: DataTypes.STRING(80),
        allowNull: false,
      },
      lastName: {
        type: DataTypes.STRING(80),
        allowNull: false,
      },
      className: {
        type: DataTypes.STRING(40),
        allowNull: false,
      },
      section: {
        type: DataTypes.STRING(16),
        allowNull: false,
      },
      parentName: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      parentMobile: {
        type: DataTypes.STRING(24),
        allowNull: false,
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      admittedOn: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
    },
    {
      tableName: 'students',
      timestamps: true,
    },
  )

  return Student
}
