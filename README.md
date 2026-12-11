# EduManage — Mini School Management System

A full-stack Mini School Management System built with **React 18 + Vite + TypeScript + Tailwind CSS v4** on the frontend and **Node.js + Express + Sequelize + MySQL** on the backend. It provides JWT-authenticated administration/teacher workflows alongside a public, read-only Parent Portal with inline media previews.

---

## Main Features

* **Admin & Teacher Authentication**
  * Email and password login using `bcrypt` password hashing and `JWT` Bearer tokens (`POST /api/auth/login`, `GET /api/auth/me`).
  * Protected frontend routes with role-based access control (`admin` and `teacher` roles).
* **Dashboard**
  * Single summary API (`GET /api/dashboard/summary`) returning live totals for students, teachers, and homework (published/draft counts), recent admissions, recent homework, student distribution by class, and weekly homework distribution.
* **Student Management** (`admin` only)
  * Create, list, view, edit, delete, search (`q`), filter by `className` and `section`, and paginate records.
  * Admission numbers are auto-generated and enforced unique on the backend (`GPS-YYYY-XXXX`); manual admission number entry or modification is rejected.
* **Teacher Management** (`admin` only)
  * Create, list, view, edit, delete, search (`q`), filter by `subject`, and paginate records.
  * Employee IDs are auto-generated and enforced unique on the backend (`EMP-XXXX`); duplicate emails are rejected (`409 Conflict`).
  * Safe deletion: teachers linked to existing homework cannot be deleted (`409 Conflict`) to avoid orphaned records or silent data loss.
* **Homework Management & Publishing** (`admin` and `teacher`)
  * Create, edit, delete, search, filter (`status`, `subject`, `className`), paginate, and publish draft homework (`PATCH /api/homework/:id/publish`).
  * Role-scoped teacher assignment (`GET /api/homework/teachers`): admins see all assignable teachers; teachers see only their own linked `Teacher` profile. `createdBy` is always assigned from the authenticated JWT on the backend.
* **Attachment Uploads (Multer, max 20 MB)**
  * Upload PDF, image (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`), and video (`.mp4`, `.webm`, `.mov`, `.avi`, `.mpeg`, `.mpg`) files up to **20 MB** (`20 * 1024 * 1024` bytes) with MIME type and extension validation.
  * Remove attachments individually or automatically clean up files when deleting homework.
* **Public Parent Portal** (no login required)
  * Displays **published homework only** (drafts and draft attachments are strictly inaccessible).
  * Search, filter by class and subject, paginate, and view full assignment details (`/parent` and `/parent/homework/:id`).
  * In-app inline previews for PDFs (`<iframe>`), images (`<img>`), and videos (`<video>` with HTTP `206` byte-range streaming) with **no download buttons or forced downloads**.

---

## Technology Stack

* **Frontend:** React `18.3.1`, Vite `8.3.2`, TypeScript `5.9.3`, Tailwind CSS `4.3.1` (`@tailwindcss/vite`), React Router DOM `6.30.2`, Axios `1.22.0`, Framer Motion `11.18.2`, Lucide React `0.577.0`, `date-fns` `4.1.0`
* **Backend:** Node.js, Express `4.21.2`, Sequelize `6.37.5`, `mysql2` `3.12.0`, `bcrypt` `5.1.1`, `jsonwebtoken` `9.0.2`, `multer`, `cors`, `helmet`, `dotenv`
* **Database:** MySQL 8.0+ (with Sequelize migrations and `database/schema.sql`)

---

## Project Folder Structure

```text
school management system/
├── .env.example                                  # Frontend Vite env template
├── index.html                                    # SPA root entry HTML
├── package.json                                  # Frontend dependencies & scripts
├── tsconfig.json                                 # TypeScript configuration
├── vite.config.ts                                # Vite + Tailwind v4 + /api proxy config
├── database/
│   └── schema.sql                                # Schema-only MySQL DDL reference
├── postman/
│   └── Mini-School-Management-System.postman_collection.json
├── pages/                                        # Standalone Magic Patterns HTML previews
└── src/
    ├── App.tsx                                   # React Router routes & guards
    ├── main.tsx                                  # React root mount + theme CSS
    ├── app/                                      # ProtectedRoute & route adapters
    ├── context/AuthContext.tsx                   # JWT session & role state
    ├── shared/edumanage/                         # AppShell, UI primitives, AttachmentViewer, Axios API services
    ├── tfBPyc9XgTgifqfUUiPJbP.frame/             # Admin Login screen
    ├── xfFWYcbg9ym8951Asc8AXV.frame/             # Dashboard screen
    ├── w6qPZQScFaDirkDnEqbkpm.frame/             # Students screen & form
    ├── taDBizcwKEEmEVyiEx3Mb9.frame/             # Teachers screen & form
    ├── e2P8scywidPcBY18aeeuT9.frame/             # Homework screen & form
    └── mQaDmA9yydHujicUhwdf6R.frame/             # Parent Portal screen
└── server/
    ├── .env.example                              # Backend env template
    ├── .sequelizerc                              # Sequelize CLI paths
    ├── package.json                              # Backend dependencies & scripts
    ├── tests/api.test.js                         # Automated backend API test suite
    └── src/
        ├── app.js                                # Express app, Helmet, CORS, routes, error middleware
        ├── server.js                             # DB authentication & HTTP server startup
        ├── config/                               # Env config, Sequelize CLI config & DB pool
        ├── controllers/                          # MVC request handlers
        ├── middlewares/                          # Auth, role checks, validation, Multer, error handler
        ├── migrations/                           # 5 Sequelize schema migrations
        ├── models/                               # Sequelize models & associations
        ├── routes/                               # Express REST routers
        ├── seeders/                              # Env-driven bcrypt admin seeder
        ├── services/                             # Business logic & transactions
        └── utils/                                # ApiError, asyncHandler, ID generators, serializers
```

---

## Prerequisites

* **Node.js:** v20+ recommended (verified on Node `v24.17.0` and npm `11.13.0`)
* **MySQL Server:** 8.0+ running locally (e.g. Windows service `MySQL80` on port `3306`)

---

## Environment Variable Setup

Never commit real `.env` files. Both root `.env` and `server/.env` are ignored by `.gitignore`.

### 1. Frontend environment (`/.env`, optional for defaults)
Copy the template from the project root:
```powershell
Copy-Item .env.example .env
```

| Variable | Purpose | Default in `.env.example` |
|---|---|---|
| `VITE_API_URL` | Frontend Axios base URL | `/api` |
| `VITE_BACKEND_URL` | Vite dev server proxy target for `/api` | `http://localhost:5000` |

### 2. Backend environment (`server/.env`, required)
Copy the backend template:
```powershell
Copy-Item server\.env.example server\.env
```
Edit `server/.env` and set your local values:

| Variable | Purpose |
|---|---|
| `PORT` | Express HTTP port (default `5000`) |
| `NODE_ENV` | `development` (or `test` when running tests) |
| `CLIENT_URL` | Allowed CORS origin (default `http://localhost:5173`) |
| `DB_HOST` | MySQL host (default `127.0.0.1`) |
| `DB_PORT` | MySQL port (default `3306`) |
| `DB_NAME` | MySQL database name (e.g. `school_management_system`) |
| `DB_USER` | Local MySQL username |
| `DB_PASSWORD` | Local MySQL password |
| `JWT_SECRET` | Long random secret used to sign/verify JWT tokens |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `1d`) |
| `ADMIN_NAME` | Initial admin display name used by the seeder |
| `ADMIN_EMAIL` | Initial admin email used by the seeder |
| `ADMIN_PASSWORD` | Initial admin password (at least 8 characters; hashed via `bcrypt` by the seeder) |

---

## Installation, Database Setup & Admin Seeder

### 1. Install dependencies
```powershell
# From project root (frontend)
npm install

# Backend
cd server
npm install
```

### 2. Create database and run Sequelize migrations
From inside `server/` (with `server/.env` configured and MySQL running):
```powershell
npm run db:create
npm run db:migrate
```
*(Alternatively, you can inspect or execute [database/schema.sql](database/schema.sql) in a fresh MySQL database for a schema-only SQL setup.)*

### 3. Seed the initial Admin user
Reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `server/.env`, hashes the password with `bcrypt`, and inserts the admin record safely (skips if the email already exists):
```powershell
npm run db:seed
```

---

## Running the Application Locally

Start the backend and frontend in **two separate terminals**:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```powershell
cd server
npm run dev
```
*(Or `npm start` to run without `nodemon`.)*

**Terminal 2 — Frontend Vite Dev Server (`http://localhost:5173`):**
```powershell
npm run dev
```

### Local Application URLs
* **Admin Login:** `http://localhost:5173/admin/login`
* **Dashboard (Admin & Teacher):** `http://localhost:5173/admin`
* **Students (Admin only):** `http://localhost:5173/admin/students`
* **Teachers (Admin only):** `http://localhost:5173/admin/teachers`
* **Homework (Admin & Teacher):** `http://localhost:5173/admin/homework`
* **Public Parent Portal:** `http://localhost:5173/parent`
* **Parent Homework Detail:** `http://localhost:5173/parent/homework/:id`
* **Standalone Magic Patterns Previews:** `http://localhost:5173/pages/<name>/` (e.g. `/pages/dashboard/`, `/pages/parent-portal/`)

---

## API Overview & Role Restrictions

All protected routes require `Authorization: Bearer <jwt_token>`.

| Endpoint | Method | Access | Notes |
|---|---|---|---|
| `/api/health` | `GET` | Public | Server health check |
| `/api/auth/login` | `POST` | Public | Returns `{ token, user }` (`passwordHash` never returned) |
| `/api/auth/me` | `GET` | Authenticated | Returns current user profile |
| `/api/dashboard/summary` | `GET` | `admin`, `teacher` | Single endpoint returning totals, recent lists & distributions |
| `/api/students` | `GET`, `POST` | `admin` | List/search/filter/paginate; `POST` auto-generates `admissionNo` |
| `/api/students/:id` | `GET`, `PUT`, `DELETE` | `admin` | `admissionNo` cannot be modified |
| `/api/teachers` | `GET`, `POST` | `admin` | List/search/filter/paginate; `POST` auto-generates `employeeId` |
| `/api/teachers/:id` | `GET`, `PUT`, `DELETE` | `admin` | `DELETE` returns `409` if homework is linked |
| `/api/homework` | `GET`, `POST` | `admin`, `teacher` | List/filter (`status`, `subject`, `className`, `q`); `createdBy` from JWT |
| `/api/homework/teachers` | `GET` | `admin`, `teacher` | Admins receive assignable teachers; teachers receive only their own record |
| `/api/homework/:id` | `GET`, `PUT`, `DELETE` | `admin`, `teacher` | `DELETE` removes attachments from DB and disk |
| `/api/homework/:id/publish` | `PATCH` | `admin`, `teacher` | Publishes draft homework |
| `/api/homework/:id/attachments` | `POST` | `admin`, `teacher` | Multipart `file` field; PDF/image/video only; **20 MB max** |
| `/api/homework/:id/attachments/:attachmentId` | `DELETE` | `admin`, `teacher` | Deletes attachment record and stored file |
| `/api/parent/homework` | `GET` | Public (Read-Only) | **Published homework only**; supports `q`, `className`, `subject`, `page`, `limit` |
| `/api/parent/homework/:id` | `GET` | Public (Read-Only) | Published homework detail only (`404` for drafts) |
| `/api/parent/attachments/:id` | `GET` | Public (Read-Only) | Streams published attachments inline (`Content-Disposition: inline`, `206` byte-range for video) |

---

## Parent Portal & Attachment Rules

* No login is required to access `/parent` or `/parent/homework/:id`.
* Only `status = 'published'` homework and their attachments are exposed; draft assignments and draft attachments return `404`.
* Attachments stream inline from `/api/parent/attachments/:id` (`Content-Disposition: inline`) and render inside the app without download buttons or download links.

---

## Running Tests, Type Checks & Production Build

### Backend API tests (uses isolated test database `<DB_NAME>_test`)
First ensure the test database is created and migrated once (from `server/`):
```powershell
$env:NODE_ENV='test'
npx sequelize-cli db:create --env test
npx sequelize-cli db:migrate --env test
npm test
```
*(In PowerShell, `$env:NODE_ENV='test'; npm test` runs `node --test tests/api.test.js` against `<DB_NAME>_test`, leaving your development database untouched.)*

### Frontend TypeScript check & production build (from project root)
```powershell
npx tsc --noEmit
npm run build
```

---

## Postman Collection

Import [postman/Mini-School-Management-System.postman_collection.json](postman/Mini-School-Management-System.postman_collection.json) into Postman:
1. Check collection variables (`baseUrl` defaults to `http://localhost:5000`, `adminEmail`, `adminPassword`).
2. Update `adminEmail` / `adminPassword` in your local Postman variables to match `server/.env`.
3. Run **Authentication → Login** — its test script automatically saves the returned JWT into the `token` collection variable for all protected requests.

---

## Troubleshooting

* **MySQL `caching_sha2_password` / `allowPublicKeyRetrieval` error:** Already handled via `dialectOptions: { allowPublicKeyRetrieval: true }` in `server/src/config/config.js` and `database.js`. Ensure the MySQL service (`MySQL80`) is running on `127.0.0.1:3306` and `DB_USER`/`DB_PASSWORD` in `server/.env` are correct.
* **413 Payload Too Large on upload:** Attachment size exceeds the **20 MB** (`20 * 1024 * 1024` bytes) assignment limit. Choose a smaller PDF, image, or video.
* **403 `"No teacher profile is linked to your account email"` when logged in as a `teacher`:** An administrator must first create a Teacher record in `/admin/teachers` using the exact same email address as that teacher's `users` account.
* **Frontend `/api` requests fail with 500/ECONNREFUSED:** Confirm the Express backend is running on port `5000` (`cd server; npm run dev`) and `VITE_BACKEND_URL` in `.env` (if created) matches it.
