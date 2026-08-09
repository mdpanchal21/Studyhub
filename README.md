# 🎓 StudyHub — Real-Time Collaborative Study & AI Learning Platform

[![Live Demo](https://img.shields.io/badge/Live%20Demo-StudyHub-brightgreen?style=for-the-badge&logo=vercel)](https://studyhub-mayank.vercel.app)
[![Node.js Version](https://img.shields.io/badge/Node.js-v20%2B-green?style=for-the-badge&logo=nodedotjs)](https://nodejs.org)
[![React Version](https://img.shields.io/badge/React-v18-blue?style=for-the-badge&logo=react)](https://react.dev)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

**StudyHub** is an enterprise-grade, full-stack collaborative study workspace designed to connect students through real-time study rooms, AI-powered doubt resolution, automated flashcard generation, interactive roadmaps, live activity streams, and video calls.

Built with a decoupled **Multi-Cloud Architecture**, StudyHub leverages **React (Vite)** on Vercel's Edge CDN and an **Express.js / Socket.io / BullMQ** micro-worker system on Render, backed by **MongoDB Atlas** and **Render Key Value Redis**.

---

## 🌟 Key Features

### 👥 Real-Time Collaborative Study Rooms
- **Instant Messaging**: Real-time room chat powered by `Socket.io` and scaled using `@socket.io/redis-adapter`.
- **Live User Presence**: Real-time online/offline member indicators and typing feedback.
- **Integrated Video Calls**: In-room peer video sessions via embedded video SDK.
- **Room Management**: Invite codes, pin rooms, member kick/approval workflows, and access controls.

### 🤖 AI-Powered Learning Engine (Google Gemini AI)
- **AI Doubt Solver**: Students submit academic doubts, and Gemini AI streams step-by-step explanations via WebSockets.
- **AI Flashcard Generator**: Instantly generates topic-focused flashcards in structured JSON format and saves them to room archives.
- **AI Interactive Quizzes**: Generates dynamic quizzes with immediate scoring and analytical feedback.

### 📚 Productivity & Study Tools
- **Flashcards & Spaced Repetition**: Study decks with interactive flip cards and session timers.
- **Interactive Roadmaps**: Structured learning paths with progress tracking.
- **Cloud File Storage**: Drag-and-drop study material uploads integrated with **Cloudinary CDN**.
- **Live Activity Feed**: Aggregated real-time timeline tracking user sessions, room joins, and achievements.

### 🔐 Security & Authentication
- **Multi-Auth System**: JWT-based authentication with `bcryptjs` password hashing + **Google OAuth 2.0**.
- **Cross-Site Cookie Security**: `sameSite: none` secure cookies for seamless cross-domain OAuth authentication.
- **DDoS & Rate Limiting**: Endpoint throttling via `express-rate-limit` behind reverse proxies (`trust proxy`).

---

## 🏗️ System Architecture

```mermaid
graph TD
    subgraph Client Layer [Frontend - Vercel Edge CDN]
        React[React 18 + Vite SPA]
        Router[React Router DOM v6]
        Tailwind[Tailwind CSS Design System]
        SocketClient[Socket.io Client]
    end

    subgraph API Layer [Backend - Render Web Service]
        Express[Express.js Server]
        Auth[JWT & Google OAuth 2.0]
        SocketServer[Socket.io Real-time Server]
        RateLimit[Express Rate Limiter]
    end

    subgraph Data & Queue Layer [Cloud Infrastructure]
        Mongo[(MongoDB Atlas M0 Cluster)]
        Redis[(Render Key Value Redis)]
        BullMQ[BullMQ Background Workers]
        Gemini[Google Gemini AI API]
        Cloudinary[Cloudinary Media CDN]
    end

    React <-->|HTTPS REST API| Express
    SocketClient <-->|WebSockets| SocketServer
    Express <-->|Mongoose ODM| Mongo
    SocketServer <-->|Redis Pub/Sub Adapter| Redis
    Express <-->|Enqueue Jobs| BullMQ
    BullMQ <-->|Process AI & Email Jobs| Redis
    BullMQ <-->|Stream Responses| Gemini
    Express <-->|Multipart File Uploads| Cloudinary
```

---

## 🛠️ Tech Stack

| Domain | Technologies Used |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide Icons, React Router DOM, Socket.io Client, Axios, React Hot Toast, React Markdown, Rehype/Remark |
| **Backend** | Node.js, Express.js, Socket.io, BullMQ, Mongoose (MongoDB), ioredis, Cloudinary, `@google/generative-ai`, Nodemailer, JWT, bcryptjs |
| **Databases** | **MongoDB Atlas** (Primary Document Store), **Render Key Value Redis** (In-Memory Pub/Sub & Worker Queues) |
| **Hosting & DevOps** | **Vercel** (Frontend CDN), **Render** (Node.js Web Service + Key Value), **cron-job.org** (24/7 Keep-Alive Uptime Monitor) |

---

## 📡 API Endpoint Reference

### 🔐 Authentication & OAuth (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `POST` | `/api/auth/register` | Register new user | ❌ |
| `POST` | `/api/auth/login` | Authenticate user & receive JWT | ❌ |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | ✅ |
| `PATCH` | `/api/auth/me` | Update user profile details | ✅ |
| `POST` | `/api/auth/me/avatar` | Upload profile avatar (Cloudinary) | ✅ |
| `GET` | `/api/auth/google` | Trigger Google OAuth 2.0 flow | ❌ |
| `GET` | `/api/auth/google/callback` | Google OAuth callback handler | ❌ |

### 🚪 Study Rooms (`/api/rooms`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `GET` | `/api/rooms` | Fetch paginated study rooms | ✅ |
| `POST` | `/api/rooms` | Create a new study room | ✅ |
| `GET` | `/api/rooms/:id` | Get study room details | ✅ |
| `POST` | `/api/rooms/join` | Join room via invite code | ✅ |
| `POST` | `/api/rooms/:id/pin` | Pin room to dashboard | ✅ |
| `DELETE` | `/api/rooms/:id` | Delete study room | ✅ |

### 🤖 AI Engine & Queues (`/api/ai`, `/api/doubts`, `/api/flashcards`)
| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `POST` | `/api/ai/ask` | Ask general AI question | ✅ |
| `POST` | `/api/doubts/:roomId` | Post academic doubt & trigger AI Worker | ✅ |
| `PATCH` | `/api/doubts/:id/resolve` | Mark doubt as resolved | ✅ |
| `POST` | `/api/flashcards/:roomId/generate` | Enqueue AI Flashcard Generation job | ✅ |
| `POST` | `/api/ai/quiz` | Generate AI Quiz on specified topic | ✅ |

---

## ⚡ Background Workers & Distributed Queues

StudyHub offloads CPU-intensive tasks to asynchronous **BullMQ** worker queues backed by Redis to guarantee non-blocking API performance ($<100\text{ms}$ latency):

1. **AI Generation Worker (`aiWorker.js`)**:
   - Handles multi-turn prompt streaming for doubts and flashcard generation.
   - Emits real-time progress chunks directly to room WebSockets via `io.to(roomId).emit('doubt-ai-chunk')`.
2. **Email Notification Worker (`emailWorker.js`)**:
   - Asynchronously dispatches room invites and transactional emails via Resend / Gmail SMTP.

---

## ⚙️ Environment Variables

### Server (`Studyhub/server/.env`)
```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/studyhub
REDIS_URL=rediss://red-xxxx:password@singapore-keyvalue.render.com:6379
JWT_SECRET=super_secret_jwt_key
JWT_EXPIRES_IN=7d
CLIENT_URL=https://studyhub-five-mu.vercel.app
SERVER_URL=https://studyhub-1w3e.onrender.com
GEMINI_API_KEY=your_google_gemini_api_key
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

### Client (`Studyhub/client/.env`)
```env
VITE_API_URL=https://studyhub-1w3e.onrender.com
```

---

## 💻 Local Development Setup

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **MongoDB**: Local instance or MongoDB Atlas URI
- **Redis**: Local Redis server or cloud Redis endpoint

### 1. Clone Repository
```bash
git clone https://github.com/mdpanchal21/Studyhub.git
cd Studyhub
```

### 2. Install & Run Backend Server
```bash
cd server
npm install
npm run dev
```
*Backend runs locally at `http://localhost:5000`*

### 3. Install & Run Frontend Client
Open a new terminal window:
```bash
cd client
npm install
npm run dev
```
*Frontend runs locally at `http://localhost:5173`*

---

## 🚀 Production Deployment

- **Frontend Deployment (Vercel)**: Deployed using `npx vercel --prod` with SPA rewrites configured in `client/vercel.json`.
- **Backend Deployment (Render)**: Deployed as a Node.js Web Service with automatic Git push CI/CD triggers on `main`.
- **Uptime Monitoring**: 24/7 keep-alive pings routed through `cron-job.org` targeting `/api/health`.

---

## 📄 Credits

Created with ❤️ by **Mayank Panchal**.
