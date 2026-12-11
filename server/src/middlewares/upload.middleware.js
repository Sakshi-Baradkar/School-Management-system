const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const multer = require('multer')
const { env } = require('../config/env')
const ApiError = require('../utils/ApiError')

const HOMEWORK_UPLOAD_DIR = path.join(env.uploadRoot, 'homework')
fs.mkdirSync(HOMEWORK_UPLOAD_DIR, { recursive: true })

const ALLOWED_TYPES = {
  '.pdf': { mimes: ['application/pdf'], kind: 'pdf' },
  '.jpg': { mimes: ['image/jpeg'], kind: 'image' },
  '.jpeg': { mimes: ['image/jpeg'], kind: 'image' },
  '.png': { mimes: ['image/png'], kind: 'image' },
  '.webp': { mimes: ['image/webp'], kind: 'image' },
  '.gif': { mimes: ['image/gif'], kind: 'image' },
  '.mp4': { mimes: ['video/mp4'], kind: 'video' },
  '.webm': { mimes: ['video/webm'], kind: 'video' },
  '.mov': { mimes: ['video/quicktime'], kind: 'video' },
  '.avi': { mimes: ['video/x-msvideo'], kind: 'video' },
  '.mpeg': { mimes: ['video/mpeg'], kind: 'video' },
  '.mpg': { mimes: ['video/mpeg'], kind: 'video' },
}

function resolveUploadPath(relativePath) {
  const root = path.resolve(env.uploadRoot)
  const resolved = path.resolve(root, relativePath)
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new ApiError(400, 'Invalid attachment storage path.')
  }
  return resolved
}

function safeUnlink(relativePath) {
  if (!relativePath) return
  try {
    const fullPath = resolveUploadPath(relativePath)
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath)
    }
  } catch (err) {
    console.error('[Upload Cleanup Warning]', err.message)
  }
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    fs.mkdirSync(HOMEWORK_UPLOAD_DIR, { recursive: true })
    cb(null, HOMEWORK_UPLOAD_DIR)
  },
  filename(req, file, cb) {
    const ext = path.extname(path.basename(file.originalname || '')).toLowerCase()
    const safeStoredName = `${crypto.randomUUID()}${ext}`
    cb(null, safeStoredName)
  },
})

function fileFilter(req, file, cb) {
  const ext = path.extname(path.basename(file.originalname || '')).toLowerCase()
  const mime = (file.mimetype || '').toLowerCase()
  const rule = ALLOWED_TYPES[ext]

  if (!rule || !rule.mimes.includes(mime)) {
    return cb(
      new ApiError(
        400,
        'Unsupported file type or mismatched file extension. Only PDF, image, and video files are allowed.',
      ),
    )
  }

  file.attachmentKind = rule.kind
  return cb(null, true)
}

const uploadHomeworkFile = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxUploadBytes, // 20 * 1024 * 1024 bytes (20 MB)
    files: 1,
  },
})

module.exports = {
  ALLOWED_TYPES,
  HOMEWORK_UPLOAD_DIR,
  resolveUploadPath,
  safeUnlink,
  uploadHomeworkFile,
}
