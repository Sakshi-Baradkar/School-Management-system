// Domain types — mirror the planned MySQL tables (students, teachers, homework).

export type Student = {
  id: number
  admissionNo: string
  firstName: string
  lastName: string
  className: string
  section: string
  parentName: string
  parentMobile: string
  address: string
  admittedOn: string // ISO date
}

export type Teacher = {
  id: number
  employeeId: string
  name: string
  email: string
  mobile: string
  subject: string
  joinedOn: string
}

export type AttachmentKind = 'pdf' | 'image' | 'video'

export type Attachment = {
  name: string
  kind: AttachmentKind
  size: string
  url: string
}

export type HomeworkStatus = 'published' | 'draft' | 'overdue'

export type Homework = {
  id: number
  title: string
  description: string
  subject: string
  className: string
  dueDate: string // ISO date
  status: HomeworkStatus
  teacher: string
  createdAt: string
  attachments: Attachment[]
}

export type AdminPage = 'dashboard' | 'students' | 'teachers' | 'homework'
