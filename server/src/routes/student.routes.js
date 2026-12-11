const express = require('express')
const studentController = require('../controllers/student.controller')
const { requireAuth, requireRole } = require('../middlewares/auth.middleware')
const { parsePositiveIntId, validateStudentBody } = require('../middlewares/validate.middleware')

const router = express.Router()

router.use(requireAuth, requireRole('admin'))

router.get('/', studentController.listStudents)
router.get('/:id', parsePositiveIntId('id'), studentController.getStudent)
router.post('/', validateStudentBody('create'), studentController.createStudent)
router.put('/:id', parsePositiveIntId('id'), validateStudentBody('update'), studentController.updateStudent)
router.delete('/:id', parsePositiveIntId('id'), studentController.deleteStudent)

module.exports = router
