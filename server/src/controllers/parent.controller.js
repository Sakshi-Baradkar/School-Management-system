const fs = require('fs')
const parentService = require('../services/parent.service')
const asyncHandler = require('../utils/asyncHandler')

function safeHeaderFilename(name) {
  return String(name || 'attachment').replace(/["\r\n\\]/g, '_')
}

const listPublishedHomework = asyncHandler(async (req, res) => {
  const result = await parentService.listPublishedHomework(req.query)
  res.status(200).json(result)
})

const getPublishedHomework = asyncHandler(async (req, res) => {
  const hw = await parentService.getPublishedHomeworkById(req.params.id)
  res.status(200).json(hw)
})

const streamAttachment = asyncHandler(async (req, res) => {
  const { attachment, fullPath, size } = await parentService.getPublishedAttachmentForStream(
    req.params.id,
  )

  const filename = safeHeaderFilename(attachment.originalName)
  res.setHeader('Content-Type', attachment.mimeType)
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Accept-Ranges', 'bytes')
  res.setHeader('Cache-Control', 'no-store')

  const range = req.headers.range
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
    if (!match) {
      res.status(416).setHeader('Content-Range', `bytes */${size}`)
      return res.end()
    }

    const start = match[1] ? Number.parseInt(match[1], 10) : 0
    const end = match[2] ? Number.parseInt(match[2], 10) : size - 1

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      end >= size ||
      start > end
    ) {
      res.status(416).setHeader('Content-Range', `bytes */${size}`)
      return res.end()
    }

    const chunkSize = end - start + 1
    res.status(206)
    res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
    res.setHeader('Content-Length', chunkSize)

    const stream = fs.createReadStream(fullPath, { start, end })
    stream.on('error', (err) => {
      if (!res.headersSent) res.status(500).end()
      else res.destroy(err)
    })
    return stream.pipe(res)
  }

  res.status(200)
  res.setHeader('Content-Length', size)
  const stream = fs.createReadStream(fullPath)
  stream.on('error', (err) => {
    if (!res.headersSent) res.status(500).end()
    else res.destroy(err)
  })
  return stream.pipe(res)
})

module.exports = {
  listPublishedHomework,
  getPublishedHomework,
  streamAttachment,
}
