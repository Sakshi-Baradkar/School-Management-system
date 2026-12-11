const { Sequelize } = require('sequelize')
const { env, validateRuntimeEnv } = require('./env')

validateRuntimeEnv()

const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  dialectOptions: {
    allowPublicKeyRetrieval: true,
  },
  logging: env.nodeEnv === 'development' ? false : false,
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
})

module.exports = sequelize
