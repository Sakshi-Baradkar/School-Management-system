const express = require('express')
const authRoutes = require('./auth.routes')

const router = express.Router()

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() })
})

router.use('/auth', authRoutes)

module.exports = router
