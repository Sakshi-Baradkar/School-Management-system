const express = require('express')
const teacherController = require('../controllers/teacher.controller')
const { requireAuth, requireRole } = require('../middlewares/auth.middleware')
const { parsePositiveIntId, validateTeacherBody } = require('../middlewares/validate.middleware')

const router = express.Router()

router.use(requireAuth, requireRole('admin'))

router.get('/', teacherController.listTeachers)
router.get('/:id', parsePositiveIntId('id'), teacherController.getTeacher)
router.post('/', validateTeacherBody('create'), teacherController.createTeacher)
router.put('/:id', parsePositiveIntId('id'), validateTeacherBody('update'), teacherController.updateTeacher)
router.delete('/:id', parsePositiveIntId('id'), teacherController.deleteTeacher)

module.exports = router
