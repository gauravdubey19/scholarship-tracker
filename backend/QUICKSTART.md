# 🚀 Quick Start Guide

Get the backend running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- MongoDB installed and running

## Step 1: Install MongoDB (if not installed)

**macOS**:
```bash
brew install mongodb-community@7.0
brew services start mongodb-community@7.0
```

**Ubuntu/Debian**:
```bash
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
```

**Docker**:
```bash
docker run -d -p 27017:27017 --name mongodb mongo:7.0
```

## Step 2: Verify MongoDB

```bash
mongosh --eval "db.version()"
# Should output: 7.0.x
```

## Step 3: Setup Backend

```bash
# Navigate to backend directory
cd backend

# Install dependencies (already done if you see node_modules/)
npm install

# Create environment file
cp .env.example .env

# Generate encryption key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Copy the output and paste it as ENCRYPTION_KEY in .env
```

## Step 4: Configure .env

Edit `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/scholarship-tracker
JWT_SECRET=your-super-secret-jwt-key-change-this
ENCRYPTION_KEY=<paste-the-generated-key-here>
```

## Step 5: Start the Server

```bash
npm run dev
```

You should see:
```
✅ MongoDB connected successfully
Mongoose connected to MongoDB
Cron scheduler successfully started.
Server running on port 5000
```

## Step 6: Test the API

Open a new terminal:

```bash
# Health check
curl http://localhost:5000/health

# Expected: {"status":"ok","message":"Backend is running"}
```

## Step 7: Register a User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123"
  }'
```

Expected response:
```json
{
  "user": {
    "id": "...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "USER"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

## Step 8: Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

## Step 9: Seed Scholarships (Optional)

First, create an admin user:

```bash
# Connect to MongoDB
mongosh scholarship-tracker

# Update user role to ADMIN
db.users.updateOne(
  { email: "john@example.com" },
  { $set: { role: "ADMIN" } }
)

# Exit
exit
```

Then trigger the scraper:

```bash
# Replace YOUR_JWT_TOKEN with the token from login
curl -X POST http://localhost:5000/api/admin/scraper/trigger \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

This will add 10 real Indian scholarships to the database!

## 🎉 Done!

Your backend is now running with:
- ✅ MongoDB connected
- ✅ User authentication working
- ✅ API endpoints ready
- ✅ Cron jobs scheduled
- ✅ WebSocket server running

## Next Steps

1. **Start the frontend**: See `frontend/README.md`
2. **Explore the API**: Check `README.md` for all endpoints
3. **View data**: Use MongoDB Compass or `mongosh`

## Troubleshooting

### MongoDB not running?
```bash
# macOS
brew services start mongodb-community@7.0

# Linux
sudo systemctl start mongod

# Docker
docker start mongodb
```

### Port 5000 already in use?
Change `PORT=5001` in `.env`

### Connection refused?
Check `MONGODB_URI` in `.env` matches your MongoDB setup

## Useful Commands

```bash
# View MongoDB data
mongosh scholarship-tracker
> db.users.find().pretty()
> db.scholarships.find().pretty()
> db.applications.find().pretty()

# Clear all data (development only!)
mongosh scholarship-tracker --eval "db.dropDatabase()"

# Check server logs
npm run dev  # Verbose output

# Build for production
npm run build
npm start
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login |
| GET | `/api/scholarships` | List scholarships |
| POST | `/api/applications` | Create application |
| GET | `/api/applications` | Get user applications |
| GET | `/api/notifications` | Get notifications |
| GET | `/api/analytics/success-rate` | Get analytics |

See `README.md` for complete API documentation.

---

**Need help?** Check:
- `SETUP.md` - Detailed setup guide
- `MIGRATION_GUIDE.md` - Technical details
- `MIGRATION_SUMMARY.md` - What changed
