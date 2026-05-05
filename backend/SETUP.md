# Backend Setup Guide - MongoDB + Mongoose

## Quick Start

### 1. Install MongoDB

Choose your platform:

**macOS**:
```bash
brew tap mongodb/brew
brew install mongodb-community@7.0
brew services start mongodb-community@7.0
```

**Ubuntu/Debian**:
```bash
# Import MongoDB public GPG key
curl -fsSL https://pgp.mongodb.com/server-7.0.asc | sudo gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg

# Add MongoDB repository
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Install MongoDB
sudo apt-get update
sudo apt-get install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

**Windows**:
1. Download MongoDB Community Server from https://www.mongodb.com/try/download/community
2. Run the installer
3. MongoDB will start automatically as a Windows service

**Docker** (Alternative):
```bash
docker run -d -p 27017:27017 --name mongodb mongo:7.0
```

### 2. Verify MongoDB is Running

```bash
# Check if MongoDB is running
mongosh --eval "db.version()"

# Should output something like: 7.0.x
```

### 3. Install Dependencies

```bash
cd backend
npm install
```

### 4. Configure Environment

```bash
# Copy example env file
cp .env.example .env

# Edit .env with your settings
nano .env
```

**Minimum required `.env` configuration**:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/scholarship-tracker
JWT_SECRET=your-super-secret-jwt-key-change-this
ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
```

**Generate a secure encryption key**:
```bash
# On macOS/Linux
openssl rand -hex 32

# Or use Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Start the Server

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm run build
npm start
```

The server will start on **http://localhost:5000**

### 6. Test the API

```bash
# Health check
curl http://localhost:5000/health

# Expected response: {"status":"ok","message":"Backend is running"}
```

## Project Structure

```
backend/
├── src/
│   ├── config/
│   │   └── database.ts          # MongoDB connection
│   ├── models/                  # Mongoose models
│   │   ├── User.model.ts
│   │   ├── Scholarship.model.ts
│   │   ├── Application.model.ts
│   │   ├── Document.model.ts
│   │   ├── BankDetail.model.ts
│   │   ├── Notification.model.ts
│   │   ├── CalendarEvent.model.ts
│   │   ├── ApplicationTracking.model.ts
│   │   └── ScraperLog.model.ts
│   ├── controllers/             # Request handlers
│   ├── middlewares/             # Auth, validation
│   ├── routes/                  # API routes
│   ├── services/                # Cron, Socket.io
│   ├── utils/                   # JWT, encryption
│   └── server.ts                # Entry point
├── .env                         # Environment variables
├── .env.example                 # Example env file
├── package.json
├── tsconfig.json
├── SETUP.md                     # This file
└── MIGRATION_GUIDE.md           # Prisma → Mongoose migration notes
```

## Database Management

### View Data

```bash
# Connect to MongoDB shell
mongosh

# Switch to database
use scholarship-tracker

# View collections
show collections

# Query users
db.users.find().pretty()

# Count documents
db.applications.countDocuments()
```

### Clear Data (Development)

```bash
mongosh scholarship-tracker --eval "db.dropDatabase()"
```

### Backup Database

```bash
# Backup
mongodump --db scholarship-tracker --out ./backup

# Restore
mongorestore --db scholarship-tracker ./backup/scholarship-tracker
```

## Seeding Data

The admin scraper endpoint will populate 10 real Indian scholarships:

```bash
# 1. Register an admin user (or update existing user role in MongoDB)
mongosh scholarship-tracker --eval 'db.users.updateOne({email:"admin@example.com"}, {$set:{role:"ADMIN"}})'

# 2. Login and get JWT token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"your-password"}'

# 3. Trigger scraper (replace YOUR_JWT_TOKEN)
curl -X POST http://localhost:5000/api/admin/scraper/trigger \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Troubleshooting

### MongoDB Connection Failed

**Error**: `MongoServerError: connect ECONNREFUSED`

**Solutions**:
1. Check if MongoDB is running:
   ```bash
   # macOS
   brew services list | grep mongodb
   
   # Linux
   sudo systemctl status mongod
   ```

2. Verify connection string in `.env`:
   ```env
   MONGODB_URI=mongodb://localhost:27017/scholarship-tracker
   ```

3. Check MongoDB logs:
   ```bash
   # macOS
   tail -f /usr/local/var/log/mongodb/mongo.log
   
   # Linux
   sudo tail -f /var/log/mongodb/mongod.log
   ```

### Port Already in Use

**Error**: `Error: listen EADDRINUSE: address already in use :::5000`

**Solution**:
```bash
# Find process using port 5000
lsof -i :5000

# Kill the process
kill -9 <PID>

# Or change port in .env
PORT=5001
```

### Mongoose Validation Errors

**Error**: `ValidationError: User validation failed`

**Solution**: Check that all required fields are provided in requests. Review model schemas in `src/models/`.

### Duplicate Key Error

**Error**: `E11000 duplicate key error collection`

**Solution**: This means you're trying to create a document with a unique field that already exists (e.g., email, application for same scholarship).

```bash
# View existing documents
mongosh scholarship-tracker --eval 'db.users.find({email:"test@example.com"})'

# Remove duplicate if needed
mongosh scholarship-tracker --eval 'db.users.deleteOne({email:"test@example.com"})'
```

## Performance Tips

### Add Indexes

```javascript
// In MongoDB shell
use scholarship-tracker

// Index for faster email lookups
db.users.createIndex({ email: 1 })

// Index for application queries
db.applications.createIndex({ user_id: 1, status: 1 })
db.applications.createIndex({ scholarship_id: 1 })

// Index for document queries
db.documents.createIndex({ application_id: 1, status: 1 })
```

### Use Lean Queries

For read-only operations, use `.lean()` to get plain JavaScript objects (faster):

```typescript
const users = await User.find().lean(); // ✅ Faster
const users = await User.find();        // ❌ Slower (Mongoose documents)
```

## Security Checklist

- [ ] Change `JWT_SECRET` to a strong random string
- [ ] Generate a secure `ENCRYPTION_KEY` (32 bytes hex)
- [ ] Use environment variables, never commit `.env`
- [ ] Enable MongoDB authentication in production
- [ ] Use HTTPS in production
- [ ] Set up rate limiting (already configured)
- [ ] Validate all user inputs (Zod validation recommended)
- [ ] Keep dependencies updated: `npm audit fix`

## Production Deployment

### MongoDB Atlas (Cloud)

1. Create account at https://www.mongodb.com/cloud/atlas
2. Create a cluster (free tier available)
3. Get connection string
4. Update `.env`:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/scholarship-tracker?retryWrites=true&w=majority
   ```

### Environment Variables

Ensure these are set in production:
```env
NODE_ENV=production
MONGODB_URI=<your-production-mongodb-uri>
JWT_SECRET=<strong-random-secret>
ENCRYPTION_KEY=<32-byte-hex-key>
CLOUDINARY_CLOUD_NAME=<your-cloudinary-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>
```

### Build and Run

```bash
npm run build
NODE_ENV=production npm start
```

## Support

For issues or questions:
1. Check `MIGRATION_GUIDE.md` for Prisma → Mongoose differences
2. Review MongoDB documentation: https://www.mongodb.com/docs/
3. Review Mongoose documentation: https://mongoosejs.com/docs/
