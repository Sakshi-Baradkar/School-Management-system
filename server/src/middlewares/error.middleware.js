const multer = require('multer')
const { env } = require('../config/env')
const ApiError = require('../utils/ApiError')

function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`))
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Internal server error'
  let errors = err.errors || null

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      statusCode = 413
      message = 'File size exceeds the maximum allowed limit of 20 MB.'
    } else {
      statusCode = 400
      message = err.message || 'File upload failed.'
    }
  } else if (err.name === 'SequelizeValidationError') {
    statusCode = 400
    message = 'Validation failed.'
    errors = err.errors.reduce((acc, item) => {
      acc[item.path] = item.message
      return acc
    }, {})
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    statusCode = 409
    message = 'A record with this unique value already exists.'
    errors = err.errors.reduce((acc, item) => {
      acc[item.path] = `${item.path} must be unique.`
      return acc
    }, {})
  } else if (err.name === 'SequelizeForeignKeyConstraintError') {
    statusCode = 400
    message = 'Referenced record does not exist.'
  }

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[Server Error]', err)
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  })
}

module.exports = { notFoundHandler, errorHandler }
