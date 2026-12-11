const express = require('express')
const dashboardController = require('../controllers/dashboard.controller')
const { requireAuth, requireRole } = require('../middlewares/auth.middleware')

const router = express.Router()

router.get('/summary', requireAuth, requireRole('admin', 'teacher'), dashboardController.getSummary)

module.exports = router
