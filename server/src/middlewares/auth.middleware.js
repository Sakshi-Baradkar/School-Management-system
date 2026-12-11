const jwt = require('jsonwebtoken')
const { env } = require('../config/env')
const { User } = require('../models')
const ApiError = require('../utils/ApiError')
const asyncHandler = require('../utils/asyncHandler')

const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Please provide a Bearer token.')
  }

  const token = header.slice(7).trim()
  if (!token) {
    throw new ApiError(401, 'Authentication token is missing.')
  }

  let payload
  try {
    payload = jwt.verify(token, env.jwt.secret)
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Session expired. Please sign in again.')
    }
    throw new ApiError(401, 'Invalid authentication token.')
  }

  const user = await User.findByPk(payload.sub)
  if (!user) {
    throw new ApiError(401, 'Authenticated user no longer exists.')
  }

  req.user = user
  next()
})

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required.'))
  }
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'))
  }
  return next()
}

module.exports = { requireAuth, requireRole }
