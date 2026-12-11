const authService = require('../services/auth.service')
const asyncHandler = require('../utils/asyncHandler')

const login = asyncHandler(async (req, res) => {
  const result = await authService.login({
    email: req.body.email,
    password: req.body.password,
  })
  res.status(200).json(result)
})

const me = asyncHandler(async (req, res) => {
  res.status(200).json(req.user.toSafeJSON())
})

module.exports = { login, me }
