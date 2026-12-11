const express = require('express')
const homeworkController = require('../controllers/homework.controller')
const { requireAuth, requireRole } = require('../middlewares/auth.middleware')
const { uploadHomeworkFile } = require('../middlewares/upload.middleware')
const { parsePositiveIntId, validateHomeworkBody } = require('../middlewares/validate.middleware')

const router = express.Router()

router.use(requireAuth, requireRole('admin', 'teacher'))

router.get('/', homeworkController.listHomework)
router.get('/teachers', homeworkController.listAssignableTeachers)
router.get('/:id', parsePositiveIntId('id'), homeworkController.getHomework)
router.post('/', validateHomeworkBody('create'), homeworkController.createHomework)
router.put('/:id', parsePositiveIntId('id'), validateHomeworkBody('update'), homeworkController.updateHomework)
router.delete('/:id', parsePositiveIntId('id'), homeworkController.deleteHomework)
router.patch('/:id/publish', parsePositiveIntId('id'), homeworkController.publishHomework)

router.post(
  '/:id/attachments',
  parsePositiveIntId('id'),
  homeworkController.ensureHomeworkBeforeUpload,
  uploadHomeworkFile.single('file'),
  homeworkController.uploadAttachment,
)
router.delete(
  '/:id/attachments/:attachmentId',
  parsePositiveIntId('id'),
  parsePositiveIntId('attachmentId'),
  homeworkController.deleteAttachment,
)

module.exports = router
