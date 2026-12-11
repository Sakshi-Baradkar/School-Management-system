// Sample data for UI previews only. In the real app these come from the API services in ./api.
import type { Homework, Student, Teacher } from './types'

export const SCHOOL_NAME = 'Greenfield Public School'
export const CLASSES = ['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10']
export const SECTIONS = ['A', 'B', 'C']
export const SUBJECTS = ['Mathematics', 'Science', 'English', 'Social Studies', 'Hindi', 'Computer Science']

const IMG_CELL = 'https://cdn.magicpatterns.com/patterns/generated-images/d9b92244-240a-457e-8d9f-e0a23ca0eb7c.jpg'
const IMG_FRACTIONS = 'https://cdn.magicpatterns.com/patterns/generated-images/af3bb54d-3aa4-4a11-9a8e-c6eedc132372.jpg'
const IMG_RIVERS = 'https://cdn.magicpatterns.com/patterns/generated-images/3ee27208-dfc2-4656-911c-7f6c7d293cfe.jpg'
const VIDEO_SAMPLE = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'

export const STUDENTS: Student[] = [
  { id: 1, admissionNo: 'GPS-2024-0412', firstName: 'Aarav', lastName: 'Sharma', className: 'Class 8', section: 'A', parentName: 'Rohit Sharma', parentMobile: '+91 98201 44721', address: '14, Lakeview Apartments, Andheri West, Mumbai', admittedOn: '2024-06-03' },
  { id: 2, admissionNo: 'GPS-2024-0418', firstName: 'Diya', lastName: 'Menon', className: 'Class 6', section: 'B', parentName: 'Lakshmi Menon', parentMobile: '+91 98670 21934', address: 'B-203, Palm Grove, Powai, Mumbai', admittedOn: '2024-06-05' },
  { id: 3, admissionNo: 'GPS-2023-0377', firstName: 'Kabir', lastName: 'Verma', className: 'Class 10', section: 'A', parentName: 'Sunita Verma', parentMobile: '+91 99300 58210', address: '7, Shanti Nagar, Goregaon East, Mumbai', admittedOn: '2023-06-12' },
  { id: 4, admissionNo: 'GPS-2024-0425', firstName: 'Ananya', lastName: 'Iyer', className: 'Class 7', section: 'C', parentName: 'Venkat Iyer', parentMobile: '+91 98190 76342', address: '22, Hill Road, Bandra West, Mumbai', admittedOn: '2024-06-10' },
  { id: 5, admissionNo: 'GPS-2022-0301', firstName: 'Vihaan', lastName: 'Patel', className: 'Class 9', section: 'B', parentName: 'Nikhil Patel', parentMobile: '+91 98922 13457', address: '501, Sunrise Towers, Malad West, Mumbai', admittedOn: '2022-06-08' },
  { id: 6, admissionNo: 'GPS-2024-0431', firstName: 'Ishita', lastName: 'Reddy', className: 'Class 5', section: 'A', parentName: 'Kavya Reddy', parentMobile: '+91 97690 88213', address: '9, Orchid Lane, Juhu, Mumbai', admittedOn: '2024-06-14' },
  { id: 7, admissionNo: 'GPS-2023-0356', firstName: 'Arjun', lastName: 'Nair', className: 'Class 8', section: 'B', parentName: 'Pradeep Nair', parentMobile: '+91 98330 47265', address: '33, Seawoods Estate, Navi Mumbai', admittedOn: '2023-06-09' },
  { id: 8, admissionNo: 'GPS-2024-0437', firstName: 'Saanvi', lastName: 'Kulkarni', className: 'Class 6', section: 'A', parentName: 'Meera Kulkarni', parentMobile: '+91 99870 31548', address: 'C-12, Shivaji Park, Dadar, Mumbai', admittedOn: '2024-06-18' },
  { id: 9, admissionNo: 'GPS-2022-0288', firstName: 'Reyansh', lastName: 'Gupta', className: 'Class 10', section: 'B', parentName: 'Amit Gupta', parentMobile: '+91 98200 66190', address: '18, Green Park, Borivali West, Mumbai', admittedOn: '2022-06-06' },
  { id: 10, admissionNo: 'GPS-2023-0369', firstName: 'Myra', lastName: 'Joshi', className: 'Class 7', section: 'A', parentName: 'Swati Joshi', parentMobile: '+91 97020 55873', address: '4, Rose Villa, Chembur, Mumbai', admittedOn: '2023-06-11' },
  { id: 11, admissionNo: 'GPS-2024-0442', firstName: 'Advik', lastName: 'Bose', className: 'Class 9', section: 'A', parentName: 'Sourav Bose', parentMobile: '+91 98676 12093', address: '66, Linking Road, Santacruz West, Mumbai', admittedOn: '2024-06-20' },
  { id: 12, admissionNo: 'GPS-2023-0381', firstName: 'Kiara', lastName: 'Fernandes', className: 'Class 5', section: 'B', parentName: 'Joseph Fernandes', parentMobile: '+91 99207 40316', address: '2, St. Paul Road, Bandra West, Mumbai', admittedOn: '2023-06-15' },
]

export const TEACHERS: Teacher[] = [
  { id: 1, employeeId: 'EMP-1021', name: 'Priya Deshpande', email: 'priya.deshpande@greenfield.edu', mobile: '+91 98200 11423', subject: 'Mathematics', joinedOn: '2019-07-01' },
  { id: 2, employeeId: 'EMP-1034', name: 'Rahul Khanna', email: 'rahul.khanna@greenfield.edu', mobile: '+91 98330 72811', subject: 'Science', joinedOn: '2020-06-15' },
  { id: 3, employeeId: 'EMP-1047', name: 'Fatima Sheikh', email: 'fatima.sheikh@greenfield.edu', mobile: '+91 97690 33570', subject: 'English', joinedOn: '2018-06-20' },
  { id: 4, employeeId: 'EMP-1052', name: 'Suresh Pillai', email: 'suresh.pillai@greenfield.edu', mobile: '+91 98922 40618', subject: 'Social Studies', joinedOn: '2021-01-11' },
  { id: 5, employeeId: 'EMP-1066', name: 'Neha Agarwal', email: 'neha.agarwal@greenfield.edu', mobile: '+91 99300 87154', subject: 'Hindi', joinedOn: '2022-06-01' },
  { id: 6, employeeId: 'EMP-1073', name: 'Daniel D’Souza', email: 'daniel.dsouza@greenfield.edu', mobile: '+91 98190 25976', subject: 'Computer Science', joinedOn: '2023-06-05' },
  { id: 7, employeeId: 'EMP-1080', name: 'Meenakshi Rao', email: 'meenakshi.rao@greenfield.edu', mobile: '+91 98670 64382', subject: 'Mathematics', joinedOn: '2017-06-12' },
  { id: 8, employeeId: 'EMP-1094', name: 'Harpreet Singh', email: 'harpreet.singh@greenfield.edu', mobile: '+91 97020 19845', subject: 'Science', joinedOn: '2024-06-03' },
]

export const HOMEWORK: Homework[] = [
  {
    id: 1, title: 'Label the parts of a plant cell', subject: 'Science', className: 'Class 8', dueDate: '2025-03-14', status: 'published', teacher: 'Rahul Khanna', createdAt: '2025-03-10',
    description: 'Study the diagram shared in class. Draw a plant cell in your notebook and label all eight parts. Write one line on the function of each part. Bring the notebook on the due date.',
    attachments: [
      { name: 'plant-cell-diagram.jpg', kind: 'image', size: '412 KB', url: IMG_CELL },
      { name: 'cell-structure-notes.pdf', kind: 'pdf', size: '1.2 MB', url: '#' },
    ],
  },
  {
    id: 2, title: 'Fractions practice — worksheet 4', subject: 'Mathematics', className: 'Class 6', dueDate: '2025-03-13', status: 'published', teacher: 'Priya Deshpande', createdAt: '2025-03-10',
    description: 'Complete all 12 questions on the worksheet. Show your working for questions 7 to 12. Use the fraction circles from the photo for reference.',
    attachments: [{ name: 'fractions-worksheet-4.jpg', kind: 'image', size: '368 KB', url: IMG_FRACTIONS }],
  },
  {
    id: 3, title: 'River systems of India — map work', subject: 'Social Studies', className: 'Class 7', dueDate: '2025-03-17', status: 'published', teacher: 'Suresh Pillai', createdAt: '2025-03-09',
    description: 'On an outline map, mark the Ganga, Yamuna, Godavari and Krishna along with two tributaries each. Use blue for rivers and label neatly.',
    attachments: [
      { name: 'river-basin-reference.jpg', kind: 'image', size: '520 KB', url: IMG_RIVERS },
      { name: 'how-rivers-form.mp4', kind: 'video', size: '8.4 MB', url: VIDEO_SAMPLE },
    ],
  },
  {
    id: 4, title: 'Essay: A day without electricity', subject: 'English', className: 'Class 9', dueDate: '2025-03-18', status: 'published', teacher: 'Fatima Sheikh', createdAt: '2025-03-08',
    description: 'Write a 300–350 word essay imagining a full day without electricity. Focus on paragraph structure: introduction, three body paragraphs and a conclusion.',
    attachments: [{ name: 'essay-rubric.pdf', kind: 'pdf', size: '240 KB', url: '#' }],
  },
  {
    id: 5, title: 'Python loops — exercise set 2', subject: 'Computer Science', className: 'Class 10', dueDate: '2025-03-20', status: 'draft', teacher: 'Daniel D’Souza', createdAt: '2025-03-11',
    description: 'Write programs for questions 1–6 using for and while loops. Submit the .py files through the lab computers on Friday.',
    attachments: [{ name: 'loops-walkthrough.mp4', kind: 'video', size: '14.1 MB', url: VIDEO_SAMPLE }],
  },
  {
    id: 6, title: 'Linear equations in one variable', subject: 'Mathematics', className: 'Class 8', dueDate: '2025-03-07', status: 'overdue', teacher: 'Meenakshi Rao', createdAt: '2025-03-03',
    description: 'Exercise 2.3 — questions 1 to 10 from the NCERT textbook. Check answers using substitution.',
    attachments: [{ name: 'exercise-2-3.pdf', kind: 'pdf', size: '610 KB', url: '#' }],
  },
  {
    id: 7, title: 'Hindi kavita — recitation practice', subject: 'Hindi', className: 'Class 5', dueDate: '2025-03-15', status: 'published', teacher: 'Neha Agarwal', createdAt: '2025-03-10',
    description: 'Learn the first two stanzas of the poem “Phool aur Kaanta”. Watch the recitation video for pronunciation.',
    attachments: [{ name: 'recitation-guide.mp4', kind: 'video', size: '6.8 MB', url: VIDEO_SAMPLE }],
  },
  {
    id: 8, title: 'Acids, bases and salts — lab report', subject: 'Science', className: 'Class 10', dueDate: '2025-03-21', status: 'draft', teacher: 'Harpreet Singh', createdAt: '2025-03-11',
    description: 'Write up the litmus test experiment: aim, materials, procedure, observations table and conclusion.',
    attachments: [],
  },
]

export const ENROLMENT_BY_CLASS = [
  { label: 'Class 5', value: 182 },
  { label: 'Class 6', value: 204 },
  { label: 'Class 7', value: 197 },
  { label: 'Class 8', value: 221 },
  { label: 'Class 9', value: 188 },
  { label: 'Class 10', value: 256 },
]

export const HOMEWORK_BY_WEEK = [
  { label: 'Feb 3', value: 18 },
  { label: 'Feb 10', value: 22 },
  { label: 'Feb 17', value: 19 },
  { label: 'Feb 24', value: 27 },
  { label: 'Mar 3', value: 24 },
  { label: 'Mar 10', value: 31 },
]
