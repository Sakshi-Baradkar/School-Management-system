'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('students', {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      admissionNo: {
        type: Sequelize.STRING(32),
        allowNull: false,
        unique: true,
      },
      firstName: {
        type: Sequelize.STRING(80),
        allowNull: false,
      },
      lastName: {
        type: Sequelize.STRING(80),
        allowNull: false,
      },
      className: {
        type: Sequelize.STRING(40),
        allowNull: false,
      },
      section: {
        type: Sequelize.STRING(16),
        allowNull: false,
      },
      parentName: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      parentMobile: {
        type: Sequelize.STRING(24),
        allowNull: false,
      },
      address: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      admittedOn: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    })

    await queryInterface.addIndex('students', ['className', 'section'], {
      name: 'idx_students_class_section',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('students')
  },
}
