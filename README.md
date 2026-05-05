# Smart Scholarship Application Tracker

A full-stack web application that helps students manage multiple scholarship applications, track deadlines, receive reminders, and analyze success rates.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js, Tailwind CSS, Recharts, Socket.io-client |
| Backend | Node.js, Express.js, Socket.io, JWT Authentication |
| Database | MongoDB via Mongoose ODM |
| Scheduler | Node Cron (deadline reminders) |

## Quick Start

### Prerequisites
- Node.js 18+
- npm
- MongoDB 6.0+ (running locally or remote connection)

### 1. Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs on **http://localhost:5000**.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:3000**.

## Features

### Core
- **User Authentication** — Register/Login with JWT, bcrypt password hashing
- **Scholarship Management** — CRUD operations with duplicate detection
- **Application Tracking** — Track status: Not Started → In Progress → Submitted → Under Review → Accepted/Rejected
- **Auto Priority Sorting** — Applications sorted by deadline proximity and status weight
- **Eligibility** — Store eligibility criteria per scholarship

### Real-Time
- **WebSocket Notifications** — Socket.io push for deadline alerts and status updates
- **Live Connection Indicator** — Green/red dot in navbar

### Scheduler
- **Node Cron** — Hourly checks for upcoming deadlines (7 days, 3 days, 24 hours)
- **Auto Status Updates** — Mark overdue applications

### Analytics
- **Dashboard Widgets** — Total applications, accepted, rejected, pending
- **Pie Charts** — Status distribution via Recharts
- **Success Rate API** — Acceptance/rejection/submission percentages

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/scholarships` | List all scholarships |
| POST | `/api/scholarships` | Create scholarship |
| PUT | `/api/scholarships/:id` | Update scholarship |
| DELETE | `/api/scholarships/:id` | Delete scholarship |
| POST | `/api/applications` | Create application |
| GET | `/api/applications` | Get user's applications (sorted) |
| PATCH | `/api/applications/:id/status` | Update status |
| GET | `/api/notifications` | Get notifications |
| PATCH | `/api/notifications/:id/read` | Mark as read |
| GET | `/api/analytics/success-rate` | Get success metrics |
| GET | `/api/analytics/stats` | Get status distribution |

## Project Structure

```
Smart-Scholarship-Application-Tracker/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/prisma.ts
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── server.ts
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/          (Next.js pages)
│   │   ├── components/   (Navbar, AnalyticsCharts)
│   │   ├── context/      (Auth, Socket providers)
│   │   └── lib/          (Axios API client)
│   └── package.json
└── README.md
```

## Environment Variables

### Backend (`.env`)
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/scholarship-tracker
JWT_SECRET=your-secret-key
ENCRYPTION_KEY=your-32-byte-hex-key
```

## License
MIT
