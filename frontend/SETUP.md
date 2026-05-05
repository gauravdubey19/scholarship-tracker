# Frontend Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment Variables

Create a `.env.local` file:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
# Backend API URL
NEXT_PUBLIC_API_URL=http://localhost:5000/api

# Socket.io Server URL
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

### 3. Start Development Server

```bash
npm run dev
```

The frontend will start on **http://localhost:3000**

## Environment Variables

The frontend requires **2 environment variables**:

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `NEXT_PUBLIC_API_URL` | Backend REST API endpoint | `http://localhost:5000/api` | Yes |
| `NEXT_PUBLIC_SOCKET_URL` | Socket.io server endpoint | `http://localhost:5000` | Yes |

### Development (Local)

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

### Production

```env
NEXT_PUBLIC_API_URL=https://your-backend-domain.com/api
NEXT_PUBLIC_SOCKET_URL=https://your-backend-domain.com
```

**Important Notes:**
- Variables **must** start with `NEXT_PUBLIC_` to be accessible in the browser
- Restart the dev server after changing environment variables
- Never commit `.env.local` to version control (it's in `.gitignore`)

## Project Structure

```
frontend/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── admin/             # Admin dashboard
│   │   ├── analytics/         # Analytics page
│   │   ├── applications/      # Application tracker
│   │   ├── calendar/          # Calendar view
│   │   ├── dashboard/         # User dashboard
│   │   ├── documents/         # Document management
│   │   ├── login/             # Login page
│   │   ├── notifications/     # Notifications
│   │   ├── profile/           # User profile
│   │   ├── register/          # Registration
│   │   └── scholarships/      # Scholarship browser
│   ├── components/            # Reusable components
│   │   ├── AnalyticsCharts.tsx
│   │   └── Navbar.tsx
│   ├── context/               # React Context providers
│   │   ├── AuthContext.tsx    # Authentication state
│   │   └── SocketContext.tsx  # WebSocket connection
│   └── lib/
│       └── api.ts             # Axios API client
├── public/                    # Static assets
├── .env.local                 # Environment variables (create this)
├── .env.example               # Example env file
├── next.config.ts             # Next.js configuration
├── tailwind.config.ts         # Tailwind CSS config
└── package.json
```

## Available Scripts

```bash
# Development server (with hot reload)
npm run dev

# Production build
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## Testing the Setup

### 1. Verify Backend is Running

```bash
curl http://localhost:5000/health
# Expected: {"status":"ok","message":"Backend is running"}
```

### 2. Start Frontend

```bash
npm run dev
```

### 3. Open Browser

Navigate to **http://localhost:3000**

You should see the landing page with:
- Login button
- Register button

### 4. Test Registration

1. Click "Register"
2. Fill in the form
3. Submit
4. You should be redirected to the dashboard

### 5. Test Real-time Features

1. Open browser DevTools → Network → WS (WebSocket)
2. You should see a WebSocket connection to `ws://localhost:5000`
3. Check the console for: `Socket connected: <socket-id>`

## Troubleshooting

### Backend Connection Failed

**Error in browser console**: `Network Error` or `ERR_CONNECTION_REFUSED`

**Solutions:**

1. **Check if backend is running:**
   ```bash
   curl http://localhost:5000/health
   ```

2. **Verify environment variables:**
   ```bash
   cat .env.local
   ```
   Make sure URLs match your backend configuration.

3. **Check backend logs:**
   ```bash
   # In backend directory
   npm run dev
   ```
   Look for: `Server running on port 5000`

4. **CORS issues:**
   The backend already has CORS enabled for all origins in development.
   If you still see CORS errors, check `backend/src/server.ts`.

### WebSocket Connection Failed

**Error**: `WebSocket connection failed` or socket not connecting

**Solutions:**

1. **Verify Socket.io server is running:**
   Backend must be running for WebSocket connections.

2. **Check NEXT_PUBLIC_SOCKET_URL:**
   ```env
   NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
   ```
   Note: No `/api` suffix for Socket.io URL!

3. **Restart frontend after env changes:**
   ```bash
   # Stop dev server (Ctrl+C)
   npm run dev
   ```

### Port 3000 Already in Use

**Error**: `Port 3000 is already in use`

**Solution:**

```bash
# Option 1: Kill the process using port 3000
lsof -ti:3000 | xargs kill -9

# Option 2: Use a different port
PORT=3001 npm run dev
```

### Build Errors

**Error**: `Module not found` or TypeScript errors

**Solutions:**

1. **Clear cache and reinstall:**
   ```bash
   rm -rf node_modules .next
   npm install
   npm run dev
   ```

2. **Check Node.js version:**
   ```bash
   node --version
   # Should be 18.x or higher
   ```

3. **Update dependencies:**
   ```bash
   npm update
   ```

## Features

### Authentication
- JWT-based authentication
- Token stored in localStorage
- Auto-redirect on login/logout
- Protected routes

### Real-time Updates
- WebSocket connection via Socket.io
- Live notifications
- Connection status indicator (green/red dot in navbar)
- Auto-reconnection on disconnect

### Pages

| Route | Description | Auth Required |
|-------|-------------|---------------|
| `/` | Landing page | No |
| `/login` | Login page | No |
| `/register` | Registration page | No |
| `/dashboard` | User dashboard | Yes |
| `/scholarships` | Browse scholarships | Yes |
| `/applications` | Application tracker | Yes |
| `/documents` | Document management | Yes |
| `/notifications` | Notifications | Yes |
| `/calendar` | Calendar view | Yes |
| `/analytics` | Analytics & stats | Yes |
| `/profile` | User profile | Yes |
| `/admin` | Admin dashboard | Yes (Admin only) |

## Production Deployment

### Vercel (Recommended)

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "Add frontend"
   git push
   ```

2. **Deploy to Vercel**
   - Go to https://vercel.com
   - Import your repository
   - Add environment variables:
     ```
     NEXT_PUBLIC_API_URL=https://your-backend.com/api
     NEXT_PUBLIC_SOCKET_URL=https://your-backend.com
     ```
   - Deploy!

### Other Platforms

**Netlify:**
```bash
npm run build
# Deploy the .next folder
```

**Docker:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## Environment Variables Checklist

- [ ] `.env.local` file created
- [ ] `NEXT_PUBLIC_API_URL` set correctly
- [ ] `NEXT_PUBLIC_SOCKET_URL` set correctly
- [ ] Backend is running on the specified URL
- [ ] Dev server restarted after env changes
- [ ] WebSocket connection working (check browser console)

## Support

For issues:
1. Check backend is running: `curl http://localhost:5000/health`
2. Check browser console for errors (F12)
3. Check Network tab for failed requests
4. Verify environment variables are loaded: `console.log(process.env.NEXT_PUBLIC_API_URL)`

---

**Frontend Setup Complete!** 🎉

Next steps:
1. Register a user
2. Browse scholarships
3. Create applications
4. Upload documents
