const express = require('express')
const authController = require('../controllers/auth.controller')
const { requireAuth } = require('../middlewares/auth.middleware')
const { validateLoginBody } = require('../middlewares/validate.middleware')

const router = express.Router()

router.post('/login', validateLoginBody, authController.login)
router.get('/me', requireAuth, authController.me)

module.exports = router
