// Route map for the Vite + React Router app. The prototype plays these screens by state;
// in the real app, wire them with <BrowserRouter> and <Routes> using these paths.
export const ROUTES = {
  login: '/admin/login',
  dashboard: '/admin',
  students: '/admin/students',
  teachers: '/admin/teachers',
  homework: '/admin/homework',
  parentPortal: '/parent',
  parentHomework: '/parent/homework/:id',
} as const
