const { DataTypes } = require('sequelize')

module.exports = (sequelize) => {
  const Teacher = sequelize.define(
    'Teacher',
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      employeeId: {
        type: DataTypes.STRING(32),
        allowNull: false,
        unique: true,
      },
      name: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(160),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      mobile: {
        type: DataTypes.STRING(24),
        allowNull: false,
      },
      subject: {
        type: DataTypes.STRING(80),
        allowNull: false,
      },
      joinedOn: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
    },
    {
      tableName: 'teachers',
      timestamps: true,
    },
  )

  return Teacher
}
