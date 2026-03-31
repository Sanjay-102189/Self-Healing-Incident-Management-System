# 🔧 SHIMS — Self-Healing Incident Management System

> **Next-generation intelligent IT Operations platform** that detects incidents and automatically resolves common issues using predefined automation rules.

---

## 🚀 Quick Start

### 1. Start the Backend API

```bash
cd backend
npm install          # Install dependencies
node seed.js         # Seed demo data (first run only)
npm start            # Start on http://localhost:5000
```

### 2. Start the Frontend

```bash
cd frontend
npm install          # Install dependencies
npm run dev          # Start on http://localhost:3000
```

### 3. Open the App

Navigate to **http://localhost:3000**

---

## 🔐 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| 👑 Admin | admin@shims.io | admin123 |
| 🔧 Engineer | engineer@shims.io | engineer123 |
| 👤 User | user@shims.io | user123 |

Or use the **Quick Demo Login** buttons on the login page.

---

## ✨ Features

### 🤖 Self-Healing Engine
- **8 built-in automation rules** that match incidents by keyword
- Multi-step healing simulation with realistic delays
- Success/failure probability per rule (configurable)
- Real-time status updates: `Open → Auto-Resolving → Resolved`

### 🚨 Incident Management
- Create incidents with title, description, severity, and category
- Automatic rule matching on creation
- Engineer override (change status, add notes)
- Retry auto-heal for failed incidents
- Comments thread per incident

### 📊 Admin Dashboard
- % auto vs manual resolution rate
- Status & severity distribution charts
- Top automation rules by trigger count
- Auto vs Manual comparison panel
- User management table

### ⚡ Automation Logs
- Live event stream with timeline view
- Grouped by incident
- Filter by event status
- Auto-refresh every 5 seconds

---

## 🔧 Automation Rules (Built-in)

| Rule | Trigger Keywords | Action |
|------|-----------------|--------|
| Service Restart | service down, 503, gateway | Restart service daemon |
| CPU Scale-Out | cpu high, cpu spike, overloaded | Scale resources horizontally |
| Cache Flush | cache, redis, cache miss | Flush & warm cache |
| Database Failover | database down, replica, pool | Promote replica |
| Deployment Rollback | deploy error, regression | Roll back deployment |
| Network Reset | dns, timeout, latency | Reset connections |
| Memory GC | memory leak, heap, oom | Force garbage collection |
| Disk Cleanup | disk full, no space | Remove old logs |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14 (App Router), Vanilla CSS |
| Backend | Node.js + Express |
| Database | LowDB (JSON file, zero config) |
| Auth | JWT + bcrypt |
| Access | RBAC (Admin / Engineer / User) |

---

## 📁 Project Structure

```
.
├── backend/
│   ├── engine/
│   │   └── autoHealer.js    # Self-healing simulation engine
│   ├── middleware/
│   │   └── auth.js          # JWT + role middleware
│   ├── routes/
│   │   ├── auth.js
│   │   ├── incidents.js
│   │   ├── rules.js
│   │   └── analytics.js
│   ├── database.js          # LowDB setup
│   ├── seed.js              # Demo data seeder
│   └── server.js            # Express entry point
│
└── frontend/
    ├── app/
    │   ├── dashboard/       # Main dashboard
    │   ├── incidents/       # Incident list + detail + new
    │   ├── automation/      # Live log viewer
    │   ├── rules/           # Automation rules CRUD
    │   ├── admin/           # Admin analytics panel
    │   ├── login/
    │   └── register/
    ├── components/
    │   ├── layout/          # AppLayout, Sidebar
    │   └── ui/              # Shared components
    ├── context/             # Auth context
    └── lib/                 # API client
```
