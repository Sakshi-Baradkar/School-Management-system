import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'

const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, '')
  const backendUrl = env.VITE_BACKEND_URL || 'http://localhost:5000'

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: backendUrl,
          changeOrigin: true,
        },
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: resolve(root, 'index.html'),
          'admin-login': resolve(root, 'pages/admin-login/index.html'),
          dashboard: resolve(root, 'pages/dashboard/index.html'),
          edumanage: resolve(root, 'pages/edumanage/index.html'),
          homework: resolve(root, 'pages/homework/index.html'),
          'parent-portal': resolve(root, 'pages/parent-portal/index.html'),
          students: resolve(root, 'pages/students/index.html'),
          teachers: resolve(root, 'pages/teachers/index.html'),
        },
      },
    },
  }
})
