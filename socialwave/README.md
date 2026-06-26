# 🌊 SocialWave — Mini Social Media Platform

A full-stack social media platform with authentication, posts, comments,
likes, and follow/unfollow. Built with **Django REST Framework** (backend)
and **Vanilla JS ES Modules** (frontend).

---

## ✨ Features

| Feature | Details |
|---|---|
| Auth | Register, login, logout — token-based (DRF Token Auth) |
| Feed | Prioritizes followed users, infinite scroll pagination |
| Posts | Create, edit, delete with optional image uploads |
| Comments | Add / delete inline comments per post |
| Likes | Toggle like/unlike with live count update |
| Follow | Follow / unfollow users, live follower counts |
| Profiles | Avatar upload, bio, follower/following modals |
| Search | Live user search in the right sidebar |

---

## 🗂 Project Structure

```
socialwave/
├── backend/                    ← Django project
│   ├── core/
│   │   ├── models.py           ← User, Post, Comment, Like, Follow
│   │   ├── serializers.py      ← DRF serializers with validation
│   │   ├── views.py            ← All REST API endpoints
│   │   ├── urls.py             ← App-level URL routing
│   │   └── admin.py            ← Django admin registration
│   ├── socialwave_project/
│   │   ├── settings.py         ← Django settings (CORS, DRF, media)
│   │   └── urls.py             ← Root URL config
│   ├── requirements.txt
│   ├── seed_data.py            ← Demo data seeder
│   └── manage.py
│
└── frontend/                   ← Vanilla JS SPA
    ├── index.html              ← App shell + all modals
    ├── css/
    │   └── main.css            ← Full design system
    └── js/
        ├── app.js              ← Router + page controllers
        ├── api.js              ← HTTP client (fetch wrapper)
        ├── components.js       ← DOM builders (post card, comments)
        └── utils.js            ← Helpers: timeAgo, toast, avatar, etc.
```

---

## 🚀 Setup Instructions

### Prerequisites
- Python 3.10+ (`python3 --version`)
- pip (`pip --version`)
- Any modern browser (Chrome/Firefox/Safari/Edge)

---

### Step 1 — Backend Setup

```bash
# Navigate to the backend directory
cd socialwave/backend

# Install Python dependencies
pip install -r requirements.txt

# Run database migrations (creates db.sqlite3)
python3 manage.py migrate

# (Optional) Create a Django superuser for /admin
python3 manage.py createsuperuser

# (Optional) Seed demo data — creates alice, bob, charlie accounts
python3 seed_data.py
```

### Step 2 — Start the Backend Server

```bash
python3 manage.py runserver
```

The API is now live at: **http://127.0.0.1:8000/api/**

> 🔑 Admin panel: http://127.0.0.1:8000/admin/

---

### Step 3 — Open the Frontend

**Option A — Direct file open (simplest):**
```bash
# macOS
open socialwave/frontend/index.html

# Linux
xdg-open socialwave/frontend/index.html

# Windows
start socialwave/frontend/index.html
```

**Option B — Serve with Python (recommended — avoids CORS edge cases):**
```bash
cd socialwave/frontend
python3 -m http.server 3000
# Open: http://localhost:3000
```

**Option C — VS Code Live Server:**
Open `frontend/index.html` with the Live Server extension → click "Go Live".

---

### Step 4 — Log In

Use any of the demo accounts (if you ran `seed_data.py`):

| Username | Password |
|----------|----------|
| alice | password123 |
| bob | password123 |
| charlie | password123 |

Or register a new account via the UI.

---

## 📡 API Reference

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register/` | Register new user | ✗ |
| POST | `/api/auth/login/` | Login, get token | ✗ |
| POST | `/api/auth/logout/` | Invalidate token | ✓ |
| GET | `/api/auth/me/` | Get own profile | ✓ |
| PUT | `/api/auth/me/` | Update profile/avatar | ✓ |

### Feed & Posts

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/feed/` | Personalized feed (followed first) | ✓ |
| GET | `/api/posts/` | All posts (paginated) | ✓ |
| POST | `/api/posts/` | Create post (multipart for image) | ✓ |
| GET | `/api/posts/<id>/` | Get single post | ✓ |
| PUT | `/api/posts/<id>/` | Edit post (owner only) | ✓ |
| DELETE | `/api/posts/<id>/` | Delete post (owner only) | ✓ |
| POST | `/api/posts/<id>/like/` | Toggle like | ✓ |

### Comments

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/posts/<id>/comments/` | List comments | ✓ |
| POST | `/api/posts/<id>/comments/` | Add comment | ✓ |
| DELETE | `/api/comments/<id>/` | Delete comment (owner) | ✓ |

### Users

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/users/?q=alice` | Search users | ✗ |
| GET | `/api/users/<username>/` | Get profile | ✗ |
| GET | `/api/users/<username>/posts/` | User's posts | ✗ |
| POST | `/api/users/<username>/follow/` | Toggle follow | ✓ |
| GET | `/api/users/<username>/followers/` | List followers | ✗ |
| GET | `/api/users/<username>/following/` | List following | ✗ |

---

## 📦 Example API Responses

### POST `/api/auth/login/`
```json
{
  "token": "e46d670bf0564abadea325e6efddf568210271d0",
  "user": {
    "id": 1,
    "username": "alice",
    "email": "alice@example.com",
    "bio": "Full-stack dev • Coffee addict",
    "avatar_url": null,
    "followers_count": 1,
    "following_count": 2,
    "date_joined": "2026-06-14T14:16:15Z",
    "is_following": false
  }
}
```

### GET `/api/feed/`
```json
{
  "count": 5,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": 5,
      "author": { "id": 3, "username": "charlie", "avatar_url": null },
      "content": "Just trained a model that hit 94% accuracy 🤖",
      "image_url": null,
      "likes_count": 2,
      "is_liked": false,
      "comments_count": 1,
      "created_at": "2026-06-14T14:16:16Z",
      "updated_at": "2026-06-14T14:16:16Z"
    }
  ]
}
```

### POST `/api/posts/<id>/like/`
```json
{ "liked": true, "likes_count": 3 }
```

### POST `/api/users/<username>/follow/`
```json
{ "following": true, "followers_count": 4 }
```

---

## 🐛 Common Errors & Fixes

### `CORS error` in browser console
**Cause:** Backend not running, or running on wrong port.
**Fix:** Ensure `python3 manage.py runserver` is running at `127.0.0.1:8000`.

### `401 Unauthorized` on all requests
**Cause:** Token missing or expired.
**Fix:** Log out and log back in. Token is stored in `localStorage` as `sw_token`.

### `400 Bad Request` on register
**Cause:** Username taken, email exists, or passwords don't match.
**Fix:** Check the error message in the form — it's surfaced from the API.

### `No module named 'corsheaders'`
**Fix:** `pip install django-cors-headers`

### `No module named 'PIL'`
**Fix:** `pip install Pillow`

### Images not loading
**Cause:** Media files not served in development.
**Fix:** Ensure `DEBUG = True` in `settings.py`. Media serving via `static()` only works in debug mode.

### Frontend shows blank page / JS errors
**Cause:** Browser doesn't support ES modules from `file://` protocol.
**Fix:** Serve with `python3 -m http.server 3000` instead of opening directly.

### `OperationalError: no such table`
**Fix:** Run `python3 manage.py migrate` — migrations haven't been applied.

---

## 🔧 Production Checklist

- [ ] Change `SECRET_KEY` to a random 50+ char string
- [ ] Set `DEBUG = False`
- [ ] Set `ALLOWED_HOSTS = ['yourdomain.com']`
- [ ] Replace SQLite with PostgreSQL
- [ ] Serve media via nginx / S3 / Cloudfront
- [ ] Run with gunicorn: `gunicorn socialwave_project.wsgi`
- [ ] Set `CORS_ALLOWED_ORIGINS` to your frontend domain only

---

## 🎨 Design System

The UI uses a custom dark-mode design system defined in `css/main.css`:

- **Background:** `#0d0f14` (deep navy)
- **Accent:** `#6366f1` (electric indigo)
- **Cards:** Glassmorphism with `backdrop-filter: blur`
- **Typography:** Inter (system-first stack)
- **Animations:** Subtle `cubic-bezier` transitions, glow effects on focus
