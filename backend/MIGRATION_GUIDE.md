# MongoDB Migration Guide

This backend has been migrated from PostgreSQL with Prisma to MongoDB with Mongoose.

## Changes Made

### 1. **Database**
- **Before**: PostgreSQL with Prisma ORM
- **After**: MongoDB with Mongoose ODM

### 2. **Dependencies**
- **Removed**: `@prisma/client`, `prisma`, `pg`
- **Added**: `mongoose@^8.0.0`

### 3. **Models**
All Prisma models have been converted to Mongoose schemas:
- `src/models/User.model.ts`
- `src/models/Scholarship.model.ts`
- `src/models/Application.model.ts`
- `src/models/Document.model.ts`
- `src/models/BankDetail.model.ts`
- `src/models/Notification.model.ts`
- `src/models/CalendarEvent.model.ts`
- `src/models/ApplicationTracking.model.ts`
- `src/models/ScraperLog.model.ts`

### 4. **Configuration**
- **Removed**: `src/config/prisma.ts`
- **Added**: `src/config/database.ts` (MongoDB connection)

### 5. **Controllers**
All controllers have been updated to use Mongoose instead of Prisma:
- `auth.controller.ts`
- `application.controller.ts`
- `scholarship.controller.ts`
- `document.controller.ts`
- `bank.controller.ts`
- `notification.controller.ts`
- `calendar.controller.ts`
- `analytics.controller.ts`
- `admin.controller.ts`

### 6. **Services**
- `cron.service.ts` - Updated to use Mongoose models
- `socket.service.ts` - No changes needed

## Setup Instructions

### 1. Install MongoDB

**macOS (using Homebrew)**:
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Linux (Ubuntu/Debian)**:
```bash
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt-get update
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
```

**Windows**:
Download and install from: https://www.mongodb.com/try/download/community

### 2. Install Dependencies

```bash
cd backend
npm install
```

### 3. Configure Environment

Create a `.env` file:
```bash
cp .env.example .env
```

Update the `.env` file with your MongoDB connection string:
```env
MONGODB_URI=mongodb://localhost:27017/scholarship-tracker
JWT_SECRET=your-secret-key
ENCRYPTION_KEY=your-32-byte-hex-key
```

### 4. Run the Application

```bash
# Development mode
npm run dev

# Production build
npm run build
npm start
```

## Key Differences

### ID Fields
- **Prisma**: Used `id` (string UUID)
- **Mongoose**: Uses `_id` (MongoDB ObjectId)
- **Solution**: Controllers convert `_id` to `id` in responses for frontend compatibility

### Queries
- **Prisma**: `prisma.user.findUnique({ where: { email } })`
- **Mongoose**: `User.findOne({ email })`

### Relations
- **Prisma**: Automatic joins with `include`
- **Mongoose**: Manual population or separate queries

### Unique Constraints
- **Prisma**: `@@unique([user_id, scholarship_id])`
- **Mongoose**: `ApplicationSchema.index({ user_id: 1, scholarship_id: 1 }, { unique: true })`

### Aggregations
- **Prisma**: `groupBy`, `aggregate`
- **Mongoose**: Manual grouping or `aggregate()` pipeline

## Data Migration

If you have existing data in PostgreSQL, you'll need to migrate it:

1. Export data from PostgreSQL
2. Transform the data format (UUID → ObjectId, etc.)
3. Import into MongoDB using `mongoimport` or custom scripts

## Verification

Test all endpoints to ensure they work correctly:

```bash
# Health check
curl http://localhost:5000/health

# Register user
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'
```

## Troubleshooting

### Connection Issues
- Ensure MongoDB is running: `brew services list` (macOS) or `sudo systemctl status mongod` (Linux)
- Check connection string in `.env`
- Verify MongoDB is listening on port 27017

### Unique Constraint Errors
- MongoDB will enforce unique indexes
- Clear test data if needed: `db.users.deleteMany({})`

### Performance
- Add indexes for frequently queried fields
- Use `.lean()` for read-only queries (faster)
- Consider aggregation pipelines for complex queries

## Rollback

If you need to rollback to Prisma:
1. Checkout the previous commit before migration
2. Run `npm install` to restore Prisma dependencies
3. Run `npx prisma generate` and `npx prisma db push`
