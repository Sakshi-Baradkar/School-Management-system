const path = require('path')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const baseConfig = {
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  dialect: 'mysql',
  dialectOptions: {
    allowPublicKeyRetrieval: true,
  },
  logging: false,
}

module.exports = {
  development: baseConfig,
  test: {
    ...baseConfig,
    database:
      process.env.DB_TEST_NAME ||
      (process.env.DB_NAME ? `${process.env.DB_NAME}_test` : undefined),
  },
  production: baseConfig,
}
