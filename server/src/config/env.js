const path = require('path')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const nodeEnv = process.env.NODE_ENV || 'development'
const configuredDbName = process.env.DB_NAME
const dbName =
  nodeEnv === 'test'
    ? process.env.DB_TEST_NAME || (configuredDbName ? `${configuredDbName}_test` : undefined)
    : configuredDbName

const env = {
  nodeEnv,
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  uploadRoot: path.resolve(__dirname, '../../uploads'),
  maxUploadBytes: 20 * 1024 * 1024, // Exact 20 MB limit
  db: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    name: dbName,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
}

function validateRuntimeEnv() {
  const missing = []
  if (!env.db.host) missing.push('DB_HOST')
  if (!env.db.name) missing.push('DB_NAME')
  if (!env.db.user) missing.push('DB_USER')
  if (env.db.password === undefined) missing.push('DB_PASSWORD')
  if (!env.jwt.secret) missing.push('JWT_SECRET')

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables in server/.env: ${missing.join(', ')}`,
    )
  }
}

module.exports = { env, validateRuntimeEnv }
