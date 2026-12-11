'use strict'

const path = require('path')
const bcrypt = require('bcrypt')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const name = (process.env.ADMIN_NAME || 'School Administrator').trim()
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
    const password = process.env.ADMIN_PASSWORD

    if (!email || !password) {
      throw new Error(
        'ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env before running the admin seeder.',
      )
    }

    const [existing] = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE email = :email LIMIT 1',
      { replacements: { email } },
    )

    if (existing.length > 0) {
      console.log(`Admin user (${email}) already exists. Skipping seed.`)
      return
    }

    const passwordHash = await bcrypt.hash(password, 10)
    const now = new Date()

    await queryInterface.bulkInsert('users', [
      {
        name,
        email,
        passwordHash,
        role: 'admin',
        createdAt: now,
        updatedAt: now,
      },
    ])
  },

  async down(queryInterface) {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
    if (!email) return
    await queryInterface.bulkDelete('users', { email })
  },
}
