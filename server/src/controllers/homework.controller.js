const homeworkService = require('../services/homework.service')
const asyncHandler = require('../utils/asyncHandler')

const listHomework = asyncHandler(async (req, res) => {
  const result = await homeworkService.listHomework(req.query)
  res.status(200).json(result)
})

const listAssignableTeachers = asyncHandler(async (req, res) => {
  const result = await homeworkService.listAssignableTeachers(req.user)
  res.status(200).json(result)
})

const getHomework = asyncHandler(async (req, res) => {
  const hw = await homeworkService.getHomeworkById(req.params.id)
  res.status(200).json(hw)
})

const createHomework = asyncHandler(async (req, res) => {
  const hw = await homeworkService.createHomework(req.body, req.user.id)
  res.status(201).json(hw)
})

const updateHomework = asyncHandler(async (req, res) => {
  const hw = await homeworkService.updateHomework(req.params.id, req.body)
  res.status(200).json(hw)
})

const publishHomework = asyncHandler(async (req, res) => {
  const hw = await homeworkService.publishHomework(req.params.id)
  res.status(200).json(hw)
})

const deleteHomework = asyncHandler(async (req, res) => {
  await homeworkService.deleteHomework(req.params.id)
  res.status(200).json({ message: 'Homework deleted successfully.' })
})

const ensureHomeworkBeforeUpload = asyncHandler(async (req, res, next) => {
  await homeworkService.ensureHomeworkExists(req.params.id)
  next()
})

const uploadAttachment = asyncHandler(async (req, res) => {
  const hw = await homeworkService.addAttachment(req.params.id, req.file)
  res.status(201).json(hw)
})

const deleteAttachment = asyncHandler(async (req, res) => {
  const hw = await homeworkService.deleteAttachment(req.params.id, req.params.attachmentId)
  res.status(200).json(hw)
})

module.exports = {
  listHomework,
  listAssignableTeachers,
  getHomework,
  createHomework,
  updateHomework,
  publishHomework,
  deleteHomework,
  ensureHomeworkBeforeUpload,
  uploadAttachment,
  deleteAttachment,
}
