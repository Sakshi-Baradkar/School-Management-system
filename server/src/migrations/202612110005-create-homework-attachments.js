'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('homework_attachments', {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      homeworkId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'homework',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      originalName: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      storedName: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      mimeType: {
        type: Sequelize.STRING(120),
        allowNull: false,
      },
      kind: {
        type: Sequelize.ENUM('pdf', 'image', 'video'),
        allowNull: false,
      },
      sizeBytes: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
      },
      filePath: {
        type: Sequelize.STRING(500),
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

    await queryInterface.addIndex('homework_attachments', ['homeworkId'], {
      name: 'idx_homework_attachments_homework_id',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('homework_attachments')
  },
}
