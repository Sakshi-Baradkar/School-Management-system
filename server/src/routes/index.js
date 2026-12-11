const express = require('express')
const authRoutes = require('./auth.routes')
const dashboardRoutes = require('./dashboard.routes')
const studentRoutes = require('./student.routes')
const teacherRoutes = require('./teacher.routes')
const homeworkRoutes = require('./homework.routes')
const parentRoutes = require('./parent.routes')

const router = express.Router()

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() })
})

router.use('/auth', authRoutes)
router.use('/dashboard', dashboardRoutes)
router.use('/students', studentRoutes)
router.use('/teachers', teacherRoutes)
router.use('/homework', homeworkRoutes)
router.use('/parent', parentRoutes)

module.exports = router
