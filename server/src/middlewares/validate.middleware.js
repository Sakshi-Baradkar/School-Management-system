const ApiError = require('../utils/ApiError')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MOBILE_RE = /^\+?[\d\s\-()]{10,16}$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_RE.test(dateStr)) return false
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  )
}

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0
}

function parsePositiveIntId(paramName = 'id') {
  return (req, res, next) => {
    const raw = req.params[paramName]
    const id = Number.parseInt(raw, 10)
    if (!Number.isInteger(id) || id <= 0 || String(id) !== String(raw)) {
      return next(new ApiError(400, `Invalid ${paramName} parameter.`))
    }
    req.params[paramName] = id
    return next()
  }
}

function validateLoginBody(req, res, next) {
  const { email, password } = req.body || {}
  const errors = {}

  if (!isNonEmptyString(email)) {
    errors.email = 'Email is required.'
  } else if (!EMAIL_RE.test(email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (typeof password !== 'string' || !password) {
    errors.password = 'Password is required.'
  }

  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Validation failed.', errors))
  }

  req.body.email = email.trim().toLowerCase()
  return next()
}

function validateStudentBody(mode = 'create') {
  return (req, res, next) => {
    const body = req.body || {}
    const errors = {}

    if (mode === 'create' && body.admissionNo !== undefined) {
      errors.admissionNo = 'Admission number is auto-generated and cannot be set manually.'
    }
    if (mode === 'update' && body.admissionNo !== undefined) {
      errors.admissionNo = 'Admission number cannot be modified.'
    }

    if (!isNonEmptyString(body.firstName)) errors.firstName = 'First name is required.'
    if (!isNonEmptyString(body.lastName)) errors.lastName = 'Last name is required.'
    if (!isNonEmptyString(body.className)) errors.className = 'Class is required.'
    if (!isNonEmptyString(body.section)) errors.section = 'Section is required.'
    if (!isNonEmptyString(body.parentName)) errors.parentName = 'Parent name is required.'

    if (!isNonEmptyString(body.parentMobile)) {
      errors.parentMobile = 'Parent mobile number is required.'
    } else if (!MOBILE_RE.test(body.parentMobile.trim())) {
      errors.parentMobile = 'Enter a valid parent mobile number (at least 10 digits).'
    } else {
      const digits = body.parentMobile.replace(/\D/g, '')
      if (digits.length < 10 || digits.length > 15) {
        errors.parentMobile = 'Parent mobile number must contain between 10 and 15 digits.'
      }
    }

    if (!isNonEmptyString(body.address)) errors.address = 'Address is required.'
    if (body.admittedOn !== undefined && !isValidCalendarDate(body.admittedOn)) {
      errors.admittedOn = 'Admitted date must be a valid YYYY-MM-DD date.'
    }

    if (Object.keys(errors).length > 0) {
      return next(new ApiError(400, 'Student validation failed.', errors))
    }

    req.body = {
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      className: body.className.trim(),
      section: body.section.trim(),
      parentName: body.parentName.trim(),
      parentMobile: body.parentMobile.trim(),
      address: body.address.trim(),
      ...(body.admittedOn !== undefined ? { admittedOn: body.admittedOn } : {}),
    }

    return next()
  }
}

function validateTeacherBody(mode = 'create') {
  return (req, res, next) => {
    const body = req.body || {}
    const errors = {}

    if (mode === 'create' && body.employeeId !== undefined) {
      errors.employeeId = 'Employee ID is auto-generated and cannot be set manually.'
    }
    if (mode === 'update' && body.employeeId !== undefined) {
      errors.employeeId = 'Employee ID cannot be modified.'
    }

    if (!isNonEmptyString(body.name)) errors.name = 'Name is required.'

    if (!isNonEmptyString(body.email)) {
      errors.email = 'Email is required.'
    } else if (!EMAIL_RE.test(body.email.trim())) {
      errors.email = 'Enter a valid email address.'
    }

    if (!isNonEmptyString(body.mobile)) {
      errors.mobile = 'Mobile number is required.'
    } else if (!MOBILE_RE.test(body.mobile.trim())) {
      errors.mobile = 'Enter a valid mobile number (at least 10 digits).'
    } else {
      const digits = body.mobile.replace(/\D/g, '')
      if (digits.length < 10 || digits.length > 15) {
        errors.mobile = 'Mobile number must contain between 10 and 15 digits.'
      }
    }

    if (!isNonEmptyString(body.subject)) errors.subject = 'Subject is required.'
    if (body.joinedOn !== undefined && !isValidCalendarDate(body.joinedOn)) {
      errors.joinedOn = 'Joined date must be a valid YYYY-MM-DD date.'
    }

    if (Object.keys(errors).length > 0) {
      return next(new ApiError(400, 'Teacher validation failed.', errors))
    }

    req.body = {
      name: body.name.trim(),
      email: body.email.trim().toLowerCase(),
      mobile: body.mobile.trim(),
      subject: body.subject.trim(),
      ...(body.joinedOn !== undefined ? { joinedOn: body.joinedOn } : {}),
    }

    return next()
  }
}

function validateHomeworkBody(mode = 'create') {
  return (req, res, next) => {
    const body = req.body || {}
    const errors = {}

    if (!isNonEmptyString(body.title)) {
      errors.title = 'Homework title is required.'
    }
    if (!isNonEmptyString(body.description) || body.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters.'
    }
    if (!isNonEmptyString(body.subject)) {
      errors.subject = 'Subject is required.'
    }
    if (!isNonEmptyString(body.className)) {
      errors.className = 'Class is required.'
    }

    if (!isValidCalendarDate(body.dueDate)) {
      errors.dueDate = 'Due date must be a valid YYYY-MM-DD date.'
    } else if (mode === 'create') {
      const today = new Date().toISOString().slice(0, 10)
      if (body.dueDate < today) {
        errors.dueDate = 'Due date cannot be in the past.'
      }
    }

    if (body.status !== undefined && !['draft', 'published'].includes(body.status)) {
      errors.status = 'Status must be either draft or published.'
    }

    const parsedTeacherId = Number(body.teacherId)
    if (body.teacherId === undefined || body.teacherId === null || body.teacherId === '') {
      errors.teacherId = 'Teacher is required.'
    } else if (!Number.isInteger(parsedTeacherId) || parsedTeacherId <= 0) {
      errors.teacherId = 'Selected teacher ID is invalid.'
    }

    if (Object.keys(errors).length > 0) {
      return next(new ApiError(400, 'Homework validation failed.', errors))
    }

    req.body = {
      title: body.title.trim(),
      description: body.description.trim(),
      subject: body.subject.trim(),
      className: body.className.trim(),
      dueDate: body.dueDate,
      status: body.status || 'draft',
      teacherId: parsedTeacherId,
    }

    return next()
  }
}

module.exports = {
  parsePositiveIntId,
  validateLoginBody,
  validateStudentBody,
  validateTeacherBody,
  validateHomeworkBody,
}
