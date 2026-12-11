import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        "admin-login": resolve(root, 'pages/admin-login/index.html'),
        "dashboard": resolve(root, 'pages/dashboard/index.html'),
        "edumanage": resolve(root, 'pages/edumanage/index.html'),
        "homework": resolve(root, 'pages/homework/index.html'),
        "parent-portal": resolve(root, 'pages/parent-portal/index.html'),
        "students": resolve(root, 'pages/students/index.html'),
        "teachers": resolve(root, 'pages/teachers/index.html'),
      },
    },
  },
})
