const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { env } = require('../config/env')
const { User } = require('../models')
const ApiError = require('../utils/ApiError')

async function login({ email, password }) {
  const user = await User.scope('withPassword').findOne({
    where: { email: email.trim().toLowerCase() },
  })

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.')
  }

  const matches = await bcrypt.compare(password, user.passwordHash)
  if (!matches) {
    throw new ApiError(401, 'Invalid email or password.')
  }

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn },
  )

  return {
    token,
    user: user.toSafeJSON(),
  }
}

module.exports = { login }
