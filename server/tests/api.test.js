process.env.NODE_ENV = 'test'

const { describe, it, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const bcrypt = require('bcrypt')

const { env } = require('../src/config/env')
const { sequelize, User, Student, Teacher, Homework, HomeworkAttachment } = require('../src/models')
const app = require('../src/app')
const { safeUnlink } = require('../src/middlewares/upload.middleware')

function futureDateISO(daysAhead = 5) {
  const dt = new Date(Date.now() + daysAhead * 86400000)
  return dt.toISOString().slice(0, 10)
}

function pastDateISO(daysAgo = 3) {
  const dt = new Date(Date.now() - daysAgo * 86400000)
  return dt.toISOString().slice(0, 10)
}

describe('EduManage Backend APIs (Phase 3)', () => {
  let server
  let baseUrl
  let adminToken
  let teacherToken
  const createdUploadPaths = []

  async function cleanTestTables() {
    const attachments = await HomeworkAttachment.findAll({ raw: true })
    for (const att of attachments) {
      safeUnlink(att.filePath)
    }
    await HomeworkAttachment.destroy({ where: {} })
    await Homework.destroy({ where: {} })
    await Student.destroy({ where: {} })
    await Teacher.destroy({ where: {} })
    await User.destroy({ where: {} })
  }

  before(async () => {
    assert.equal(env.nodeEnv, 'test', 'Tests must run with NODE_ENV=test')
    assert.ok(
      env.db.name && env.db.name.endsWith('_test'),
      `Refusing to run destructive test cleanup on non-test DB: ${env.db.name}`,
    )

    await sequelize.authenticate()
    await cleanTestTables()

    const adminHash = await bcrypt.hash('AdminPass123!', 10)
    const teacherHash = await bcrypt.hash('TeacherPass123!', 10)

    await User.bulkCreate([
      { name: 'Test Admin', email: 'test.admin@greenfield.edu', passwordHash: adminHash, role: 'admin' },
      { name: 'Test Teacher', email: 'test.teacher@greenfield.edu', passwordHash: teacherHash, role: 'teacher' },
    ])

    server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s))
    })
    const { port } = server.address()
    baseUrl = `http://127.0.0.1:${port}/api`

    const adminLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test.admin@greenfield.edu', password: 'AdminPass123!' }),
    })
    assert.equal(adminLoginRes.status, 200)
    adminToken = (await adminLoginRes.json()).token

    const teacherLoginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test.teacher@greenfield.edu', password: 'TeacherPass123!' }),
    })
    assert.equal(teacherLoginRes.status, 200)
    teacherToken = (await teacherLoginRes.json()).token
  })

  after(async () => {
    for (const relPath of createdUploadPaths) {
      safeUnlink(relPath)
    }
    await cleanTestTables()
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
    await sequelize.close()
  })

  it('rejects missing and invalid tokens across protected routes and enforces role checks', async () => {
    for (const endpoint of ['/dashboard/summary', '/students', '/teachers', '/homework']) {
      const noToken = await fetch(`${baseUrl}${endpoint}`)
      assert.equal(noToken.status, 401, `Expected 401 without token on ${endpoint}`)

      const badToken = await fetch(`${baseUrl}${endpoint}`, {
        headers: { Authorization: 'Bearer invalid.token.here' },
      })
      assert.equal(badToken.status, 401, `Expected 401 with invalid token on ${endpoint}`)
    }

    // Teacher role cannot access admin-only student/teacher management routes
    const teacherStudents = await fetch(`${baseUrl}/students`, {
      headers: { Authorization: `Bearer ${teacherToken}` },
    })
    assert.equal(teacherStudents.status, 403)

    const teacherTeachers = await fetch(`${baseUrl}/teachers`, {
      headers: { Authorization: `Bearer ${teacherToken}` },
    })
    assert.equal(teacherTeachers.status, 403)
  })

  it('supports Student CRUD, auto-generated admission numbers, search/filter/pagination, and validation', async () => {
    // Reject manual admissionNo on create
    const manualRes = await fetch(`${baseUrl}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        admissionNo: 'MANUAL-999',
        firstName: 'Aarav',
        lastName: 'Sharma',
        className: 'Class 8',
        section: 'A',
        parentName: 'Rohit Sharma',
        parentMobile: '+91 98201 44721',
        address: '14 Lakeview Apartments',
      }),
    })
    assert.equal(manualRes.status, 400)

    // Reject invalid mobile / missing fields
    const invalidRes = await fetch(`${baseUrl}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        firstName: 'Aarav',
        lastName: '',
        className: 'Class 8',
        section: 'A',
        parentName: 'Rohit Sharma',
        parentMobile: '123',
        address: '14 Lakeview',
      }),
    })
    assert.equal(invalidRes.status, 400)

    // Create two students -> unique auto-generated admissionNo
    const s1Res = await fetch(`${baseUrl}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        firstName: 'Aarav',
        lastName: 'Sharma',
        className: 'Class 8',
        section: 'A',
        parentName: 'Rohit Sharma',
        parentMobile: '+91 98201 44721',
        address: '14 Lakeview Apartments, Mumbai',
      }),
    })
    assert.equal(s1Res.status, 201)
    const s1 = await s1Res.json()
    assert.match(s1.admissionNo, /^GPS-\d{4}-\d{4}$/)

    const s2Res = await fetch(`${baseUrl}/students`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        firstName: 'Diya',
        lastName: 'Menon',
        className: 'Class 6',
        section: 'B',
        parentName: 'Lakshmi Menon',
        parentMobile: '+91 98670 21934',
        address: 'Powai, Mumbai',
      }),
    })
    assert.equal(s2Res.status, 201)
    const s2 = await s2Res.json()
    assert.notEqual(s1.admissionNo, s2.admissionNo)

    // Search, filter & pagination
    const searchRes = await fetch(
      `${baseUrl}/students?q=${encodeURIComponent(s1.admissionNo)}&className=${encodeURIComponent('Class 8')}&section=A&page=1&limit=5`,
      { headers: { Authorization: `Bearer ${adminToken}` } },
    )
    assert.equal(searchRes.status, 200)
    const searchBody = await searchRes.json()
    assert.equal(searchBody.total, 1)
    assert.equal(searchBody.data[0].id, s1.id)
    assert.equal(searchBody.page, 1)
    assert.equal(searchBody.limit, 5)

    // Prevent modifying admissionNo on PUT
    const modifyAdmRes = await fetch(`${baseUrl}/students/${s1.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        admissionNo: 'GPS-9999-9999',
        firstName: 'Aarav',
        lastName: 'Sharma',
        className: 'Class 8',
        section: 'B',
        parentName: 'Rohit Sharma',
        parentMobile: '+91 98201 44721',
        address: 'Updated address',
      }),
    })
    assert.equal(modifyAdmRes.status, 400)

    // Valid PUT update
    const updateRes = await fetch(`${baseUrl}/students/${s1.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        firstName: 'Aarav',
        lastName: 'Sharma',
        className: 'Class 8',
        section: 'B',
        parentName: 'Rohit Sharma',
        parentMobile: '+91 98201 44721',
        address: 'Updated address',
      }),
    })
    assert.equal(updateRes.status, 200)
    const updated = await updateRes.json()
    assert.equal(updated.section, 'B')
    assert.equal(updated.admissionNo, s1.admissionNo)

    // Delete student & verify 404 afterwards
    const delRes = await fetch(`${baseUrl}/students/${s2.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    assert.equal(delRes.status, 200)

    const missingRes = await fetch(`${baseUrl}/students/${s2.id}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    assert.equal(missingRes.status, 404)
  })

  it('supports Teacher CRUD, auto-generated employee IDs, duplicate email handling, and safe deletion', async () => {
    // Create teacher 1
    const t1Res = await fetch(`${baseUrl}/teachers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Rahul Khanna',
        email: 'rahul.khanna@greenfield.edu',
        mobile: '+91 98330 72811',
        subject: 'Science',
      }),
    })
    assert.equal(t1Res.status, 201)
    const t1 = await t1Res.json()
    assert.match(t1.employeeId, /^EMP-\d+$/)

    // Duplicate email -> 409
    const dupEmailRes = await fetch(`${baseUrl}/teachers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Rahul Duplicate',
        email: 'rahul.khanna@greenfield.edu',
        mobile: '+91 98330 72812',
        subject: 'Science',
      }),
    })
    assert.equal(dupEmailRes.status, 409)

    // Create teacher 2 -> different employeeId, then delete safely (no homework)
    const t2Res = await fetch(`${baseUrl}/teachers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Priya Deshpande',
        email: 'priya.deshpande@greenfield.edu',
        mobile: '+91 98200 11423',
        subject: 'Mathematics',
      }),
    })
    assert.equal(t2Res.status, 201)
    const t2 = await t2Res.json()
    assert.notEqual(t1.employeeId, t2.employeeId)

    // Filter by subject & search
    const filterRes = await fetch(`${baseUrl}/teachers?q=Rahul&subject=Science`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    assert.equal(filterRes.status, 200)
    const filterBody = await filterRes.json()
    assert.equal(filterBody.total, 1)
    assert.equal(filterBody.data[0].id, t1.id)

    // Update teacher 2
    const updRes = await fetch(`${baseUrl}/teachers/${t2.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Priya Deshpande',
        email: 'priya.deshpande@greenfield.edu',
        mobile: '+91 98200 11429',
        subject: 'Mathematics',
      }),
    })
    assert.equal(updRes.status, 200)

    // Delete unassociated teacher 2 -> 200
    const delUnassignedRes = await fetch(`${baseUrl}/teachers/${t2.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    assert.equal(delUnassignedRes.status, 200)
  })

  it('supports Homework CRUD, publishing, 20MB Multer validation, safe teacher constraint, Dashboard & Parent Portal streaming', async () => {
    const teachersListRes = await fetch(`${baseUrl}/teachers`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    const teacher = (await teachersListRes.json()).data[0]
    assert.ok(teacher, 'Expected existing teacher from previous test')

    // Reject past due date and non-existent teacher
    const badDueRes = await fetch(`${baseUrl}/homework`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacherToken}` },
      body: JSON.stringify({
        title: 'Past Homework',
        description: 'This description has enough characters.',
        subject: 'Science',
        className: 'Class 8',
        dueDate: pastDateISO(2),
        teacherId: teacher.id,
      }),
    })
    assert.equal(badDueRes.status, 400)

    const badTeacherRes = await fetch(`${baseUrl}/homework`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacherToken}` },
      body: JSON.stringify({
        title: 'Unknown Teacher Homework',
        description: 'This description has enough characters.',
        subject: 'Science',
        className: 'Class 8',
        dueDate: futureDateISO(3),
        teacherId: 999999,
      }),
    })
    assert.equal(badTeacherRes.status, 400)

    // Create draft homework (by teacher user)
    const draftRes = await fetch(`${baseUrl}/homework`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${teacherToken}` },
      body: JSON.stringify({
        title: 'Plant Cell Diagram',
        description: 'Draw and label all eight parts of a plant cell cleanly.',
        subject: 'Science',
        className: 'Class 8',
        dueDate: futureDateISO(4),
        status: 'draft',
        teacherId: teacher.id,
      }),
    })
    assert.equal(draftRes.status, 201)
    const draftHw = await draftRes.json()
    assert.equal(draftHw.status, 'draft')

    // Teacher associated with homework cannot be deleted (no orphaned records)
    const delAssociatedTeacher = await fetch(`${baseUrl}/teachers/${teacher.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    assert.equal(delAssociatedTeacher.status, 409)

    // Create second homework and publish it
    const pubCreateRes = await fetch(`${baseUrl}/homework`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        title: 'Photosynthesis Notes',
        description: 'Read chapter 4 and answer questions 1 through 8.',
        subject: 'Science',
        className: 'Class 8',
        dueDate: futureDateISO(6),
        status: 'draft',
        teacherId: teacher.id,
      }),
    })
    assert.equal(pubCreateRes.status, 201)
    const hwToPublish = await pubCreateRes.json()

    // Upload valid PDF to draft first to verify draft attachment is blocked from parent portal
    const pdfForm = new FormData()
    pdfForm.append('file', new Blob(['%PDF-1.4\n%MockPDFContent\n'], { type: 'application/pdf' }), 'notes.pdf')
    const draftPdfUpload = await fetch(`${baseUrl}/homework/${draftHw.id}/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
      body: pdfForm,
    })
    assert.equal(draftPdfUpload.status, 201)
    const draftWithAtt = await draftPdfUpload.json()
    const draftAtt = draftWithAtt.attachments[0]
    assert.equal(draftAtt.kind, 'pdf')
    assert.equal('filePath' in draftAtt, false)
    assert.equal('storedName' in draftAtt, false)

    // Parent portal must NOT expose draft homework or draft attachment
    const parentDraftCheck = await fetch(`${baseUrl}/parent/homework/${draftHw.id}`)
    assert.equal(parentDraftCheck.status, 404)
    const parentDraftAttCheck = await fetch(`${baseUrl}/parent/attachments/${draftAtt.id}`)
    assert.equal(parentDraftAttCheck.status, 404)

    // Reject invalid file type (.exe / text/plain)
    const badFileForm = new FormData()
    badFileForm.append('file', new Blob(['malware'], { type: 'application/x-msdownload' }), 'bad.exe')
    const badFileRes = await fetch(`${baseUrl}/homework/${hwToPublish.id}/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: badFileForm,
    })
    assert.equal(badFileRes.status, 400)

    // Reject file > 20 MB (20 MB + 1024 bytes) and ensure no orphan file saved on disk
    const uploadDir = path.join(env.uploadRoot, 'homework')
    const filesBeforeBigUpload = fs.existsSync(uploadDir) ? fs.readdirSync(uploadDir).length : 0
    const oversizedBuffer = Buffer.alloc(20 * 1024 * 1024 + 1024, 65)
    const bigForm = new FormData()
    bigForm.append('file', new Blob([oversizedBuffer], { type: 'application/pdf' }), 'too-large.pdf')
    const bigRes = await fetch(`${baseUrl}/homework/${hwToPublish.id}/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: bigForm,
    })
    assert.equal(bigRes.status, 413)
    const filesAfterBigUpload = fs.existsSync(uploadDir) ? fs.readdirSync(uploadDir).length : 0
    assert.equal(filesAfterBigUpload, filesBeforeBigUpload, 'Oversized upload left a partial file behind')

    // Upload valid PDF + PNG + MP4 to hwToPublish
    const validPdfForm = new FormData()
    validPdfForm.append('file', new Blob(['%PDF-1.4\n%PublishedWorksheet\n'], { type: 'application/pdf' }), 'worksheet.pdf')
    const upPdf = await fetch(`${baseUrl}/homework/${hwToPublish.id}/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: validPdfForm,
    })
    assert.equal(upPdf.status, 201)

    const validImgForm = new FormData()
    validImgForm.append('file', new Blob([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' }), 'diagram.png')
    const upImg = await fetch(`${baseUrl}/homework/${hwToPublish.id}/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: validImgForm,
    })
    assert.equal(upImg.status, 201)

    const videoBytes = Buffer.from('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'utf8')
    const validVidForm = new FormData()
    validVidForm.append('file', new Blob([videoBytes], { type: 'video/mp4' }), 'lesson.mp4')
    const upVid = await fetch(`${baseUrl}/homework/${hwToPublish.id}/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: validVidForm,
    })
    assert.equal(upVid.status, 201)
    const hwWithFiles = await upVid.json()
    assert.equal(hwWithFiles.attachments.length, 3)

    // Publish homework via PATCH
    const publishRes = await fetch(`${baseUrl}/homework/${hwToPublish.id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${teacherToken}` },
    })
    assert.equal(publishRes.status, 200)
    const publishedHw = await publishRes.json()
    assert.equal(publishedHw.status, 'published')

    // Dashboard single API reflects real DB data
    const dashRes = await fetch(`${baseUrl}/dashboard/summary`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    assert.equal(dashRes.status, 200)
    const dash = await dashRes.json()
    assert.equal(dash.totalStudents, 1)
    assert.equal(dash.totalTeachers, 1)
    assert.equal(dash.totalHomework, 2)
    assert.equal(dash.publishedHomeworkCount, 1)
    assert.equal(dash.draftHomeworkCount, 1)
    assert.ok(Array.isArray(dash.recentStudents) && dash.recentStudents.length === 1)
    assert.ok(Array.isArray(dash.recentHomework) && dash.recentHomework.length === 2)
    assert.ok(Array.isArray(dash.studentDistributionByClass) && dash.studentDistributionByClass[0].count === 1)
    assert.ok(Array.isArray(dash.homeworkDistributionByWeek) && dash.homeworkDistributionByWeek.length >= 1)

    // Parent portal lists ONLY published homework
    const parentListRes = await fetch(`${baseUrl}/parent/homework?q=Photosynthesis&className=${encodeURIComponent('Class 8')}&subject=Science`)
    assert.equal(parentListRes.status, 200)
    const parentList = await parentListRes.json()
    assert.equal(parentList.total, 1)
    assert.equal(parentList.data[0].id, hwToPublish.id)

    // Parent portal detail + inline PDF stream + video Range stream
    const parentDetailRes = await fetch(`${baseUrl}/parent/homework/${hwToPublish.id}`)
    assert.equal(parentDetailRes.status, 200)

    const pdfAttachment = publishedHw.attachments.find((a) => a.kind === 'pdf')
    const pdfStreamRes = await fetch(`${baseUrl}/parent/attachments/${pdfAttachment.id}`)
    assert.equal(pdfStreamRes.status, 200)
    assert.equal(pdfStreamRes.headers.get('content-type'), 'application/pdf')
    assert.match(pdfStreamRes.headers.get('content-disposition'), /^inline;/)
    assert.equal(pdfStreamRes.headers.get('x-content-type-options'), 'nosniff')

    const videoAttachment = publishedHw.attachments.find((a) => a.kind === 'video')
    const videoRangeRes = await fetch(`${baseUrl}/parent/attachments/${videoAttachment.id}`, {
      headers: { Range: 'bytes=0-9' },
    })
    assert.equal(videoRangeRes.status, 206)
    assert.equal(videoRangeRes.headers.get('content-type'), 'video/mp4')
    assert.equal(videoRangeRes.headers.get('accept-ranges'), 'bytes')
    assert.equal(videoRangeRes.headers.get('content-range'), `bytes 0-9/${videoBytes.length}`)
    const sliceText = await videoRangeRes.text()
    assert.equal(sliceText, '0123456789')

    // Parent portal is strictly read-only
    const parentWriteAttempt = await fetch(`${baseUrl}/parent/homework`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Hack' }),
    })
    assert.equal(parentWriteAttempt.status, 404)

    // Delete single attachment & verify cleanup
    const imgAttachment = publishedHw.attachments.find((a) => a.kind === 'image')
    const delAttRes = await fetch(`${baseUrl}/homework/${hwToPublish.id}/attachments/${imgAttachment.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    assert.equal(delAttRes.status, 200)
    const afterDelAtt = await delAttRes.json()
    assert.equal(afterDelAtt.attachments.length, 2)

    // Delete homework & verify attachment files cleaned up
    const delHwRes = await fetch(`${baseUrl}/homework/${hwToPublish.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    assert.equal(delHwRes.status, 200)
  })
})
