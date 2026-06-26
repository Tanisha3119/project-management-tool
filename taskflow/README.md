# ⚡ TaskFlow

**Collaborative project management that flows.**

TaskFlow is a full-stack, real-time Kanban-style project management tool — built as a clean, modern alternative to Trello/Asana. Create projects, invite teammates, organize tasks on a drag-and-drop board, and collaborate live with comments, notifications, and an activity feed.

### Brand identity
| | |
|---|---|
| **Name** | TaskFlow |
| **Tagline** | *Collaborative project management that flows.* |
| **Primary color** | Indigo `#6366f1` |
| **Theme** | Dark mode, modern SaaS aesthetic, Inter typeface |
| **Feel** | Calm, focused, fast — minimal chrome, maximum clarity |

---

## ✨ Features

- **Auth** — JWT-based registration/login with bcrypt password hashing and protected routes
- **Projects** — Create projects, invite teammates via an 8-character invite code, manage roles (owner/admin/member)
- **Kanban board** — Drag-and-drop tasks across customizable columns (To Do / In Progress / Done)
- **Tasks** — Title, rich description, priority, due date, multiple assignees, labels, and checklists
- **Real-time collaboration** — Live task updates, instant comments, and typing indicators via Socket.io
- **Notifications** — In-app notification center for assignments, comments, and project invites
- **Activity log** — Full audit trail of who did what and when, per project
- **Responsive, dark-mode UI** — Built with a custom design system (no UI framework dependency)

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (hooks, functional components), React Router, `@hello-pangea/dnd` for drag-and-drop |
| Backend | Node.js, Express |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Real-time | Socket.io |
| Styling | Hand-written CSS design system (CSS variables, no Tailwind/MUI dependency) |

---

## 📁 Project Structure

```
taskflow/
├── backend/
│   ├── config/          # DB connection
│   ├── controllers/      # Route handler logic
│   ├── middleware/      # Auth & project-access guards
│   ├── models/           # Mongoose schemas (User, Project, Task, Comment, Activity, Notification)
│   ├── routes/           # Express routers
│   ├── services/         # Notification service
│   ├── socket/           # Socket.io server setup
│   ├── utils/seed.js     # Sample data seeder
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
└── frontend/
    ├── public/
    └── src/
        ├── components/
        │   ├── auth/        (reserved for future auth widgets)
        │   ├── board/       # KanbanBoard, TaskCard, TaskModal, CreateTaskModal, etc.
        │   ├── layout/       # AppLayout, Sidebar, Header
        │   └── notifications/ (notification UI lives in Header)
        ├── contexts/        # AuthContext, NotificationContext
        ├── pages/           # LoginPage, RegisterPage, DashboardPage, ProjectPage, ProfilePage
        ├── services/        # api.js (Axios), socket.js (Socket.io client)
        ├── App.js
        └── index.js
```

---

## 🚀 Getting Started (Local Setup)

### Prerequisites
- Node.js v18+
- MongoDB running locally (`mongodb://localhost:27017`) **or** a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster

### 1. Clone & install

```bash
# Backend
cd backend
npm install

# Frontend (in a new terminal)
cd frontend
npm install
```

### 2. Configure environment variables

**Backend** — copy `.env.example` to `.env`:
```bash
cd backend
cp .env.example .env
```
Edit `.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/taskflow
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
```

**Frontend** — copy `.env.example` to `.env`:
```bash
cd frontend
cp .env.example .env
```
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

### 3. Seed sample data (optional but recommended)

```bash
cd backend
npm run seed
```

This creates 4 demo users, 2 projects, and several tasks/comments. Login credentials after seeding:

| Email | Password |
|---|---|
| alice@taskflow.io | password123 |
| bob@taskflow.io   | password123 |
| carol@taskflow.io | password123 |
| dev@taskflow.io   | password123 |

### 4. Run the app

```bash
# Terminal 1 — backend
cd backend
npm run dev      # nodemon, auto-restarts on change
# or: npm start

# Terminal 2 — frontend
cd frontend
npm start
```

- Backend API → `http://localhost:5000/api`
- Frontend app → `http://localhost:3000`

The app will open automatically in your browser. Log in with one of the seeded accounts above, or register a new one.

---

## 📡 API Reference (Summary)

All endpoints are prefixed with `/api`. Protected routes require an `Authorization: Bearer <token>` header.

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create account → returns JWT |
| POST | `/auth/login` | Login → returns JWT |
| GET  | `/auth/me` | Get current user (protected) |
| POST | `/auth/logout` | Logout (protected) |

### Projects
| Method | Endpoint | Description |
|---|---|---|
| GET    | `/projects` | List my projects |
| POST   | `/projects` | Create a project |
| POST   | `/projects/join` | Join via invite code (`{ inviteCode }`) |
| GET    | `/projects/:id` | Get project + its tasks |
| PUT    | `/projects/:id` | Update project (admin only) |
| DELETE | `/projects/:id` | Delete project (owner only) |
| GET    | `/projects/:id/activity` | Get activity log |
| DELETE | `/projects/:id/members/:userId` | Remove a member (admin only) |

### Tasks
| Method | Endpoint | Description |
|---|---|---|
| POST   | `/tasks` | Create task |
| GET    | `/tasks/:id` | Get a task |
| PUT    | `/tasks/:id` | Update task (status, assignees, checklist, etc.) |
| PUT    | `/tasks/reorder` | Bulk reorder after drag-and-drop |
| DELETE | `/tasks/:id` | Archive/delete a task |

### Comments
| Method | Endpoint | Description |
|---|---|---|
| GET    | `/comments/task/:taskId` | List comments for a task |
| POST   | `/comments` | Add comment (`{ taskId, content }`) |
| PUT    | `/comments/:id` | Edit own comment |
| DELETE | `/comments/:id` | Delete own comment |

### Notifications
| Method | Endpoint | Description |
|---|---|---|
| GET | `/notifications` | List my notifications |
| PUT | `/notifications/:id/read` | Mark one as read |
| PUT | `/notifications/read-all` | Mark all as read |
| DELETE | `/notifications/:id` | Delete a notification |

### Users
| Method | Endpoint | Description |
|---|---|---|
| GET | `/users/search?q=` | Search users by name/email |
| PUT | `/users/me` | Update profile (name, bio, avatar color) |
| PUT | `/users/me/password` | Change password |

---

## 🔌 Real-time Events (Socket.io)

The client connects with a JWT in the handshake (`socket.handshake.auth.token`). Key events:

| Event (server → client) | Payload |
|---|---|
| `task:created` / `task:updated` / `task:deleted` | `{ task }` / `{ taskId }` |
| `task:reordered` | `{ tasks: [...] }` |
| `comment:created` / `comment:updated` / `comment:deleted` | `{ comment, taskId }` |
| `comment:typing` / `comment:stop_typing` | `{ user, taskId }` |
| `notification:new` | `{ notification }` |
| `project:updated` / `project:member_removed` | `{ project }` / `{ userId }` |

Clients emit `project:join` / `project:leave` to enter/leave a project's real-time room.

---

## ☁️ Deployment Guide

### Database — MongoDB Atlas
1. Create a free cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Add a database user and whitelist your deployment IP (or `0.0.0.0/0` for simplicity)
3. Copy the connection string into your backend's `MONGO_URI`

### Backend — Render or Railway
1. Push this repo to GitHub
2. Create a new **Web Service**, point it at the `backend/` directory
3. Build command: `npm install` · Start command: `npm start`
4. Add environment variables: `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL` (your deployed frontend URL), `PORT` (usually auto-set by the platform)

### Frontend — Vercel or Netlify
1. Import the repo, set the root directory to `frontend/`
2. Build command: `npm run build` · Output directory: `build`
3. Add environment variables: `REACT_APP_API_URL` (your deployed backend `/api` URL), `REACT_APP_SOCKET_URL` (your deployed backend root URL)
4. Update the backend's `CLIENT_URL` env var to match your deployed frontend URL (for CORS)

---

## 🧪 Quick Smoke Test Checklist

1. Register two accounts (e.g. in two browser windows)
2. Account A: create a project, copy the invite code
3. Account B: join via invite code (Dashboard → "Join Project")
4. Account A: create a task, assign it to Account B
5. Account B: should see a real-time notification appear instantly
6. Either account: drag a task between columns — both windows update live
7. Open the task, add a comment — it appears instantly in the other window with a typing indicator beforehand

---

## 📄 License

This project is provided as-is for educational and demonstration purposes.
