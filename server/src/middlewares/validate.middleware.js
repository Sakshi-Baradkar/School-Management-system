const ApiError = require('../utils/ApiError')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateLoginBody(req, res, next) {
  const { email, password } = req.body || {}
  const errors = {}

  if (typeof email !== 'string' || !email.trim()) {
    errors.email = 'Email is required.'
  } else if (!EMAIL_RE.test(email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (typeof password !== 'string' || !password) {
    errors.password = 'Password is required.'
  }

  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Validation failed.', errors))
  }

  req.body.email = email.trim().toLowerCase()
  return next()
}

module.exports = { validateLoginBody }
