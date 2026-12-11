function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

function serializeAttachment(att) {
  const plain = typeof att.get === 'function' ? att.get({ plain: true }) : att
  return {
    id: plain.id,
    homeworkId: plain.homeworkId,
    originalName: plain.originalName,
    mimeType: plain.mimeType,
    kind: plain.kind,
    sizeBytes: plain.sizeBytes,
    streamUrl: `/api/parent/attachments/${plain.id}`,
    createdAt: plain.createdAt,
  }
}

function serializeHomework(hw) {
  const plain = typeof hw.get === 'function' ? hw.get({ plain: true }) : hw
  const isOverdue = plain.status === 'published' && String(plain.dueDate) < todayISO()

  return {
    id: plain.id,
    title: plain.title,
    description: plain.description,
    subject: plain.subject,
    className: plain.className,
    dueDate: plain.dueDate,
    status: plain.status,
    isOverdue,
    teacherId: plain.teacherId,
    teacher: plain.teacher
      ? {
          id: plain.teacher.id,
          employeeId: plain.teacher.employeeId,
          name: plain.teacher.name,
          subject: plain.teacher.subject,
        }
      : null,
    createdBy: plain.createdBy,
    attachments: Array.isArray(plain.attachments)
      ? plain.attachments.map(serializeAttachment)
      : [],
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  }
}

module.exports = {
  todayISO,
  serializeAttachment,
  serializeHomework,
}
