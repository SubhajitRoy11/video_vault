# 🎬 VideoVault

> Full-stack video upload, content sensitivity analysis, and streaming platform built with Node.js + Express + MongoDB + React + Vite.

---

## 📋 Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Local Development Setup](#local-development-setup)
5. [Environment Variables](#environment-variables)
6. [API Documentation](#api-documentation)
7. [Deploying to Render](#deploying-to-render)
8. [Architecture Overview](#architecture-overview)
9. [Key Feature Implementation](#key-feature-implementation)
10. [Role-Based Access Control](#role-based-access-control)
11. [Design Decisions & Assumptions](#design-decisions--assumptions)

---

## ✅ Features

| Feature | Status |
|---|---|
| JWT Authentication (Register / Login) | ✅ |
| Role-Based Access Control (viewer / editor / admin) | ✅ |
| Multi-Tenant User Isolation | ✅ |
| Video Upload with Progress Indicator | ✅ |
| Real-Time Processing Updates via Socket.io | ✅ |
| Content Sensitivity Analysis Pipeline | ✅ |
| HTTP Range Request Video Streaming | ✅ |
| Video Library with Filtering & Pagination | ✅ |
| Admin User Management Dashboard | ✅ |
| Responsive Dark-Mode UI | ✅ |
| Rate Limiting & Security Headers | ✅ |
| Comprehensive Error Handling | ✅ |
| Jest API Tests | ✅ |

---

## 🛠 Tech Stack

### Backend
| Package | Purpose |
|---|---|
| Node.js (LTS) | Runtime |
| Express.js | HTTP framework |
| MongoDB + Mongoose | Database & ODM |
| Socket.io | Real-time WebSocket events |
| Multer | Multipart video uploads |
| JSON Web Token (JWT) | Stateless authentication |
| bcryptjs | Password hashing |
| Joi | Request validation |
| Helmet | Security headers |
| express-rate-limit | Rate limiting |
| Winston | Structured logging |
| fluent-ffmpeg | Video metadata extraction |
| Jest + Supertest | API testing |

### Frontend
| Package | Purpose |
|---|---|
| React 18 | UI framework |
| Vite | Build tool & dev server |
| React Router v6 | Client-side routing |
| Axios | HTTP client |
| Socket.io-client | Real-time updates |
| react-hot-toast | Toast notifications |
| lucide-react | Icon library |
| date-fns | Date formatting |
| CSS Modules | Scoped component styles |

---

## 📁 Project Structure

```
videovault/
├── backend/
│   ├── config/
│   │   ├── database.js        # MongoDB connection
│   │   ├── socket.js          # Socket.io init + emit helpers
│   │   └── multer.js          # File upload config
│   ├── controllers/
│   │   ├── authController.js  # Register, login, me
│   │   ├── videoController.js # Upload, list, stream, delete, stats
│   │   └── userController.js  # Admin user CRUD
│   ├── middleware/
│   │   ├── auth.js            # JWT verify + RBAC
│   │   ├── errorHandler.js    # Global error handler
│   │   ├── rateLimiter.js     # Rate limiting
│   │   └── validation.js      # Joi schemas
│   ├── models/
│   │   ├── User.js            # User schema + methods
│   │   └── Video.js           # Video schema + virtuals
│   ├── routes/
│   │   ├── auth.js
│   │   ├── videos.js
│   │   └── users.js
│   ├── services/
│   │   └── videoProcessor.js  # Sensitivity analysis pipeline
│   ├── tests/
│   │   └── api.test.js
│   ├── utils/
│   │   └── logger.js          # Winston logger
│   ├── uploads/               # Created at runtime (gitignored)
│   ├── logs/                  # Created at runtime (gitignored)
│   ├── .env.example
│   ├── server.js              # Entry point
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/          # LoginPage, RegisterPage
│   │   │   ├── Dashboard/     # Dashboard, AdminUsers
│   │   │   ├── Layout/        # AppLayout, LoadingScreen
│   │   │   ├── Upload/        # UploadPage
│   │   │   ├── VideoLibrary/  # VideoLibrary, VideoDetail
│   │   │   └── Player/        # PlayerPage
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   │   └── useVideoSocket.js
│   │   ├── services/
│   │   │   ├── api.js         # Axios instance + all API calls
│   │   │   └── socket.js      # Socket.io client
│   │   ├── styles/
│   │   │   └── global.css     # Design tokens + utility classes
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
├── .gitignore
├── package.json               # Root convenience scripts
└── README.md
```

---

## 🚀 Local Development Setup

### Prerequisites

- **Node.js** ≥ 18 LTS — [nodejs.org](https://nodejs.org)
- **MongoDB Atlas** account (free tier works) — [mongodb.com/atlas](https://www.mongodb.com/atlas)
- **Git**
- Optional: **ffmpeg** installed globally for real metadata extraction

### Step 1 — Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/videovault.git
cd videovault
```

### Step 2 — Configure backend

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and fill in:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/videovault
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d
MAX_FILE_SIZE=524288000
UPLOAD_PATH=./uploads
FRONTEND_URL=http://localhost:5173
```

### Step 3 — Configure frontend

```bash
cd ../frontend
cp .env.example .env
```

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### Step 4 — Install dependencies

```bash
# From the root
cd ../backend && npm install
cd ../frontend && npm install
```

Or use the root convenience script:
```bash
npm run install:all
```

### Step 5 — Run development servers

Open **two terminals**:

```bash
# Terminal 1 — Backend (port 5000)
cd backend
npm run dev

# Terminal 2 — Frontend (port 5173)
cd frontend
npm run dev
```

Visit: **http://localhost:5173**

### Step 6 — Seed an admin user (optional)

After the server is running, register via the UI with role **admin** or POST directly:

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","email":"admin@videovault.com","password":"Admin@123456","role":"admin","organization":"demo"}'
```

### Step 7 — Run tests

```bash
cd backend
npm test
```

---

## 🔐 Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | Server port (default: 5000) |
| `NODE_ENV` | No | `development` / `production` |
| `MONGODB_URI` | **Yes** | Full MongoDB connection string |
| `JWT_SECRET` | **Yes** | Long random secret for signing JWTs |
| `JWT_EXPIRES_IN` | No | Token TTL (default: `7d`) |
| `MAX_FILE_SIZE` | No | Max upload bytes (default: 524288000 = 500MB) |
| `UPLOAD_PATH` | No | Directory for uploaded files (default: `./uploads`) |
| `FRONTEND_URL` | **Yes** | Frontend origin for CORS |

### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Backend API base URL |
| `VITE_SOCKET_URL` | Socket.io server URL |

---

## 📡 API Documentation

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | None | Create account |
| POST | `/api/auth/login` | None | Login, returns JWT |
| GET | `/api/auth/me` | Bearer | Get current user |
| PUT | `/api/auth/change-password` | Bearer | Change password |

### Videos

| Method | Endpoint | Role | Description |
|---|---|---|---|
| GET | `/api/videos` | Any | List videos (filtered, paginated) |
| POST | `/api/videos/upload` | editor/admin | Upload video (multipart) |
| GET | `/api/videos/stats` | Any | Dashboard stats |
| GET | `/api/videos/:id` | Any | Get single video metadata |
| GET | `/api/videos/:id/stream` | Any | Stream video (Range requests) |
| PUT | `/api/videos/:id` | editor/admin | Update metadata |
| DELETE | `/api/videos/:id` | editor/admin | Soft delete |
| POST | `/api/videos/:id/reprocess` | admin | Re-run analysis pipeline |

#### Upload Request (multipart/form-data)
```
file:        <video file>
title:       "My Video"
description: "Optional description"
tags:        ["tag1","tag2"]   (or comma-separated string)
category:    "tutorial"
isPublic:    false
```

#### Video List Query Parameters
```
page=1          Pagination page
limit=12        Items per page
status=         pending | processing | completed | failed
sensitivity=    pending | safe | flagged | review
search=         Full-text search
category=       Category filter
sortBy=         createdAt | title | size
sortOrder=      asc | desc
startDate=      ISO date
endDate=        ISO date
```

### Users (Admin Only)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users` | List all users |
| GET | `/api/users/:id` | Get user |
| PUT | `/api/users/:id` | Update role/status |
| DELETE | `/api/users/:id` | Delete user |
| POST | `/api/users/:id/assign-video` | Assign video to viewer |

---

## ☁️ Deploying to Render

### Architecture on Render

```
Render Web Service (Backend)  ←→  MongoDB Atlas
Render Static Site (Frontend) ←→  Render Backend
```

### Step 1 — Push to GitHub

```bash
git add .
git commit -m "Initial commit"
git push origin main
```

### Step 2 — Create MongoDB Atlas cluster

1. Go to [mongodb.com/atlas](https://mongodb.com/atlas) → create free M0 cluster
2. **Database Access**: create user with password
3. **Network Access**: Add `0.0.0.0/0` (allow all IPs for Render)
4. Copy the connection string: `mongodb+srv://user:pass@cluster.mongodb.net/videovault`

### Step 3 — Deploy Backend on Render

1. Go to [render.com](https://render.com) → **New** → **Web Service**
2. Connect your GitHub repo
3. Configure:
   - **Name**: `videovault-backend`
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free (or Starter for production)

4. Add Environment Variables (in Render dashboard → Environment):
   ```
   NODE_ENV=production
   MONGODB_URI=<your Atlas URI>
   JWT_SECRET=<long random string — use openssl rand -hex 32>
   JWT_EXPIRES_IN=7d
   MAX_FILE_SIZE=524288000
   UPLOAD_PATH=./uploads
   FRONTEND_URL=https://YOUR-FRONTEND.onrender.com
   ```

5. Click **Create Web Service** — note the URL: `https://videovault-backend.onrender.com`

> ⚠️ **Note on file uploads on Render Free Tier**: Render's free tier has an ephemeral filesystem — uploaded files will be lost on each deploy/restart. For production, replace local disk storage with **AWS S3** or **Cloudinary**. The code is structured to make this swap easy (just change the `filePath` stored in MongoDB and the stream endpoint).

### Step 4 — Deploy Frontend on Render

1. **New** → **Static Site**
2. Connect same repo
3. Configure:
   - **Name**: `videovault-frontend`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`

4. Add Environment Variables:
   ```
   VITE_API_URL=https://videovault-backend.onrender.com/api
   VITE_SOCKET_URL=https://videovault-backend.onrender.com
   ```

5. Click **Create Static Site**

### Step 5 — Update Backend CORS

Go back to the backend service on Render and update:
```
FRONTEND_URL=https://videovault-frontend.onrender.com
```

Then **Manual Deploy** to apply the change.

### Step 6 — Verify Deployment

- Visit your frontend URL
- Register an admin account
- Upload a test video
- Watch real-time processing in the dashboard

---

## 🏗 Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (React)                        │
│                                                             │
│  AuthContext ──► API Service ──► Axios ──► /api/*           │
│                                                             │
│  useVideoSocket ──► Socket.io-client ──► ws://server        │
└─────────────────────────────┬───────────────────────────────┘
                              │ HTTP + WebSocket
┌─────────────────────────────▼───────────────────────────────┐
│                     SERVER (Express)                         │
│                                                             │
│  Routes ──► Middleware (auth, validate) ──► Controllers      │
│                     │                                        │
│              videoProcessor.js (pipeline)                    │
│                     │                                        │
│           Socket.io emitProgress / emitComplete              │
└─────────────────────┬───────────────────────────────────────┘
                      │ Mongoose ODM
┌─────────────────────▼───────────────────────────────────────┐
│                   MongoDB (Atlas)                            │
│                                                             │
│   users collection     videos collection                    │
└─────────────────────────────────────────────────────────────┘
```

### Request Lifecycle

1. React component calls `videoAPI.upload(formData, onProgress)`
2. Axios sends `POST /api/videos/upload` with JWT header + upload progress callback
3. Express: `authenticate` middleware verifies JWT → attaches `req.user`
4. `authorize('editor','admin')` checks role
5. `multer` saves file to disk, populates `req.file`
6. `videoController.uploadVideo` creates Video document in MongoDB → responds `201`
7. Background: `processVideo(videoId, userId)` fires async
8. Pipeline emits Socket.io events at each stage → frontend receives via `useVideoSocket` hook → UI updates live

---

## 🔑 Key Feature Implementation

### 1. Video Upload Pipeline

**File:** `backend/controllers/videoController.js` — `uploadVideo()`  
**File:** `backend/services/videoProcessor.js` — `processVideo()`

```
Theory:
- Multer intercepts multipart/form-data, validates MIME type + size
- File saved to disk with UUID filename (prevents collisions and path traversal)
- MongoDB document created immediately with status = 'pending'
- Controller responds 201 right away (non-blocking UX)
- processVideo() runs async in background via Promise (fire and forget)

Pseudo-code:
  POST /upload
    ├── multer validates MIME type ∈ allowed set, size ≤ MAX_FILE_SIZE
    ├── save to uploads/videos/<uuid>.ext
    ├── Video.create({ title, filename, uploadedBy, status: 'pending' })
    ├── res.json(201, { video })           ← immediate response
    └── processVideo(id, userId)           ← async background
```

### 2. Content Sensitivity Analysis Pipeline

**File:** `backend/services/videoProcessor.js`

```
Theory:
5-stage pipeline runs entirely in the background after upload:

Stage 1 - Validation (10%):  Check file exists on disk
Stage 2 - Metadata (25%):   Extract duration/resolution via ffprobe
Stage 3 - Analysis (40-75%): Sample N frames; score each frame across
                              4 categories: violence, adult, hate, spam
Stage 4 - Optimization (80%): Prepare for streaming (set streamingReady=true)
Stage 5 - Complete (100%):   Persist final scores; emit 'processing_complete'

Classification Logic:
  overallScore = violence*0.35 + adult*0.35 + hate*0.2 + spam*0.1
  if violence > 60 OR adult > 60 OR hate > 50  → status = 'flagged'
  elif violence > 35 OR adult > 35 OR hate > 30 → status = 'review'
  else                                           → status = 'safe'

Pseudo-code:
  processVideo(videoId, userId):
    for each stage:
      await Video.findByIdAndUpdate(videoId, { stage, progress })
      emitProgress(userId, videoId, { stage, progress, message })
    
    details = await analyzeFrames(videoId, duration)
    { status, score, reason } = classify(details)
    
    await Video.findByIdAndUpdate(videoId, {
      processingStatus: 'completed',
      sensitivityStatus: status,
      sensitivityScore: score,
      streamingReady: true
    })
    emitComplete(userId, videoId, { status, score })

NOTE: In production, replace analyzeFrames() with calls to
Google Video Intelligence API or AWS Rekognition.
The function signature stays the same — just the inference changes.
```

### 3. Real-Time Updates via Socket.io

**Backend:** `backend/config/socket.js`  
**Frontend:** `frontend/src/services/socket.js` + `frontend/src/hooks/useVideoSocket.js`

```
Theory:
- Socket.io maintains a persistent WebSocket connection
- Each authenticated user joins a private room: user:<userId>
- Each video also has its own room: video:<videoId>
- Backend emits to both rooms on every pipeline stage transition
- Frontend hook subscribes to events and triggers React state updates

Pseudo-code:
  Server:
    io.use(jwtMiddleware)           ← authenticate socket
    socket.join(`user:${userId}`)  ← personal room
    
    emitProgress(userId, videoId, data):
      io.to(`user:${userId}`).emit('processing_progress', data)
      io.to(`video:${videoId}`).emit('processing_progress', data)

  Client (useVideoSocket hook):
    useEffect:
      socket.on('processing_progress', handler)
      socket.on('processing_complete', handler)
      socket.on('processing_error', handler)
      return () => socket.off(...)   ← cleanup on unmount
```

### 4. HTTP Range Request Streaming

**File:** `backend/controllers/videoController.js` — `streamVideo()`

```
Theory:
HTTP Range requests (RFC 7233) allow browsers to request specific byte
ranges of a file. This enables:
  - Seeking to any position in a video without downloading the whole file
  - Resumable downloads
  - The HTML5 <video> element to work natively

Pseudo-code:
  GET /api/videos/:id/stream
    range = req.headers['range']    ← e.g. "bytes=0-1048575"
    
    if range:
      [start, end] = parse(range)
      end = end || fileSize - 1
      chunkSize = end - start + 1
      
      stream = fs.createReadStream(filePath, { start, end })
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': video.mimeType
      })
      stream.pipe(res)
    else:
      res.writeHead(200, { 'Content-Length': fileSize, ... })
      fs.createReadStream(filePath).pipe(res)
```

### 5. Multi-Tenant Architecture

**Files:** `backend/models/User.js`, `backend/controllers/videoController.js`

```
Theory:
Each user belongs to an organization. Data is isolated per organization.
The User model has a canAccessVideo() method that enforces access rules.

Access Matrix:
  admin  → sees all videos in their organization
  editor → sees only videos they uploaded
  viewer → sees only videos explicitly assigned to them

Pseudo-code:
  listVideos():
    if user.role === 'admin':
      query = { organization: user.organization }
    elif user.role === 'viewer':
      query = { _id: { $in: user.assignedVideos } }
    else:  # editor
      query = { uploadedBy: user._id }

  User.canAccessVideo(video):
    if role === 'admin': return true
    if video.uploadedBy === this._id: return true
    if role === 'viewer': return assignedVideos.includes(video._id)
    return false
```

### 6. JWT Authentication & RBAC

**Files:** `backend/controllers/authController.js`, `backend/middleware/auth.js`

```
Theory:
- Stateless JWT tokens stored in localStorage
- Token payload: { id, role }
- Middleware verifies signature + expiry on every protected route
- authorize() factory creates role-check middleware

Pseudo-code:
  authenticate(req, res, next):
    token = req.headers.authorization.split(' ')[1]
    decoded = jwt.verify(token, JWT_SECRET)
    user = await User.findById(decoded.id)
    req.user = user
    next()

  authorize(...roles):
    return (req, res, next):
      if roles.includes(req.user.role): next()
      else: res.status(403)

  Usage in routes:
    router.post('/upload', authenticate, authorize('editor','admin'), uploadVideo)
```

---

## 👥 Role-Based Access Control

| Action | Viewer | Editor | Admin |
|---|---|---|---|
| Register/Login | ✅ | ✅ | ✅ |
| View assigned videos | ✅ | ✅ | ✅ |
| Upload videos | ❌ | ✅ | ✅ |
| Edit own videos | ❌ | ✅ | ✅ |
| Delete own videos | ❌ | ✅ | ✅ |
| View all org videos | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |
| Reprocess videos | ❌ | ❌ | ✅ |
| Assign videos to viewers | ❌ | ❌ | ✅ |

---

## 🔧 Design Decisions & Assumptions

### Assumptions
1. **Sensitivity analysis is simulated** — The `analyzeFrames()` function uses deterministic pseudo-random scoring based on the video ID. Replace with a real ML API (Google Video Intelligence, AWS Rekognition) by changing that one function — everything else stays identical.

2. **Local file storage** — Videos are stored on the server filesystem. For production deployment on Render (ephemeral disk), migrate `filePath` to an S3/GCS URL and update the stream endpoint to proxy from cloud storage.

3. **Single server** — Socket.io runs on the same Express server. For horizontal scaling, add a Redis adapter (`@socket.io/redis-adapter`) so events broadcast across multiple instances.

4. **Organization = tenant** — Users sharing the same `organization` string are in the same tenant. Admins see all videos within their org; editors see only their own uploads.

### Key Design Choices

- **Fire-and-forget processing**: The upload endpoint responds immediately with `201` and runs the processing pipeline as a background async function. This gives instant feedback to the user while heavy processing happens in the background.

- **Soft deletes**: Videos are never physically deleted — `isDeleted: true` hides them from all queries. This allows recovery and prevents broken references.

- **Progress via Socket.io rooms**: Using named rooms (`user:id`, `video:id`) instead of broadcasting to everyone eliminates the need for client-side filtering and reduces unnecessary traffic.

- **Vite proxy in development**: `vite.config.js` proxies `/api` to `localhost:5000`, so the frontend and backend can run on different ports without CORS issues during development.

- **CSS Modules**: All component styles use CSS Modules to ensure zero class name collisions and make styles co-located with components.

- **Joi validation layer**: All incoming request bodies are validated with Joi schemas in a dedicated middleware layer before reaching controllers, keeping controller code clean.
