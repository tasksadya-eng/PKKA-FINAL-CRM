# Greva Wellness CRM

A fully functional CRM with a secure Node.js backend. Minimal UI, role-based access, bcrypt password hashing, and JWT auth.

## Features

- **Super Admin**: Full control. Create agents, manage leads, assign leads.
- **Agents**: See only assigned leads, update status and notes. No access to other data.
- **Security**: bcrypt password hashing, JWT auth, server-side role checks.

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS
- **Backend**: Node.js, Express, SQLite (better-sqlite3)
- **Auth**: JWT (7-day expiry), bcrypt

## Getting Started

### Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run backend and frontend together:
   ```bash
   npm run dev:all
   ```
   - Backend: http://localhost:3001
   - Frontend: http://localhost:5173 (proxies /api to backend)

Or run separately:
   ```bash
   npm run dev:server   # Backend only
   npm run dev          # Frontend only (needs backend for API)
   ```

### Production Build

```bash
npm run build
npm run start
```

Serve on `PORT` (default 3001). Set `NODE_ENV=production` and `JWT_SECRET` in your environment.

## Deploy to Render (Free)

1. Push your code to GitHub.
2. Create a new Web Service on [Render](https://render.com).
3. Connect your repo.
4. Build command: `npm install && npm run build`
5. Start command: `npm run start`
6. Add environment variables:
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = (generate a random string, e.g. `openssl rand -hex 32`)

Render's free tier: 750 hours/month, spins down after 15 min of inactivity.

## First-Time Setup

1. Visit the app → **Create Super Admin** (name, Admin ID, password).
2. Log in as admin.
3. **Add Agent** to create agent accounts.
4. Add leads and assign them to agents.
5. Agents sign in with their ID and password.
