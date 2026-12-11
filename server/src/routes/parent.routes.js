const express = require('express')
const parentController = require('../controllers/parent.controller')
const { parsePositiveIntId } = require('../middlewares/validate.middleware')

const router = express.Router()

router.get('/homework', parentController.listPublishedHomework)
router.get('/homework/:id', parsePositiveIntId('id'), parentController.getPublishedHomework)
router.get('/attachments/:id', parsePositiveIntId('id'), parentController.streamAttachment)

module.exports = router
