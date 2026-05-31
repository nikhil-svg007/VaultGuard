# VaultGuard

VaultGuard is a real-time banking dashboard with an integrated fraud detection engine. It features distinct user portals for everyday customers and bank admins/analysts. Built with Node.js, React, MongoDB, Redis, and Socket.io.

## Features
- **Real-Time Fraud Detection**: Scans transactions based on large amounts, high velocity, unusual hours, and round figures.
- **Live Updates**: Pushes new transactions and fraud alerts to connected clients instantly via Socket.io.
- **Admin Controls**: Enables admins to monitor live transaction streams, freeze accounts, dispute, and rollback suspicious transfers.
- **Security**: JWT authentication, hashed passwords, and Redis rate-limiting (max 100 requests/minute).

## Tech Stack
- **Backend**: Node.js, Express, Socket.io
- **Database**: MongoDB, Mongoose
- **Caching/Rate Limit**: Redis
- **Frontend**: React, Vite, Redux Toolkit, Tailwind CSS, Recharts

## Project Structure
- `/server`: Contains the Express API, Mongoose models, and Fraud Engine.
- `/client`: Contains the React dashboard application.

## Prerequisites
- Node.js installed
- MongoDB running on `localhost:27017`
- Redis server running on `localhost:6379`

## Setup Instructions

### 1. Backend Setup
\`\`\`bash
cd server
npm install
npm run dev # (or node index.js)
\`\`\`

### 2. Frontend Setup
\`\`\`bash
cd client
npm install
npm run dev
\`\`\`

### 3. Seed Database
To populate the database with initial users and transactions, run:
\`\`\`bash
cd server
node seed.js
\`\`\`

**Seed Credentials (Password for all: `Test@1234`):**
- Admin: `admin@vaultguard.com`
- Analyst: `analyst@vaultguard.com`
- User: `user@vaultguard.com`

## API Endpoints

### Auth
- `POST /api/auth/register` - Register a user
- `POST /api/auth/login` - Login

### Transactions
- `POST /api/transactions/send` - Initiate transfer (User)
- `GET /api/transactions/history` - Get transaction history
- `POST /api/transactions/:id/dispute` - Mark as disputed (Admin)
- `POST /api/transactions/:id/rollback` - Reverse transaction (Admin)

### Admin
- `GET /api/admin/stats` - Dashboard metrics
- `GET /api/admin/flagged` - Active fraud alerts
- `POST /api/admin/freeze/:accountNumber` - Freeze an account
- `GET /api/admin/audit-log` - System audit log
