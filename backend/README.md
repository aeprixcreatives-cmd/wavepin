# PasaHero Backend

Dual-validated passenger monitoring backend for public transport (Jeepneys, Modern PUVs, Buses).
Built with **Node.js**, **Express**, **Prisma ORM**, **Socket.IO**, **Zod**, and **Bull Queues** on **Redis** and **PostgreSQL / TimescaleDB**.

---

## 🏗️ Architecture & Modules

The backend is structured into modular domain components following the `controller -> service -> routes -> schema -> test` pattern:

| Module | Purpose | Key Endpoints / Features |
|---|---|---|
| `auth` | User authentication & session | `register`, `login`, `refresh`, `logout`, `me` |
| `users` | User management & RBAC | CRUD operations, Driver & Conductor assignment |
| `vehicles` | Fleet management | CRUD + real-time GPS location updates |
| `routes` | Route definitions & stops | CRUD + LTFRB fare configuration linkage |
| `trips` | Trip lifecycle management | `start`, `end`, active trips list, trip history |
| `passenger-events` | Passenger logging & fares | Manual boarding/alighting count + Fare collection |
| `cv` | Computer Vision ingestion | Edge detection feed from YOLOv8 + ByteTrack units |
| `gps` | Telemetry & positioning | High-frequency GPS logging (TimescaleDB) & history |
| `analytics` | Management reporting | Revenue, Ridership volume, Discrepancies, Vehicle KPIs |
| `discrepancies` | Audit & reconciliation | Discrepancy alert feed, status lifecycle, resolution |

---

## ⚡ Background Jobs (Bull + Redis)

- `reconciliationQueue` (`src/jobs/reconciliation.job.ts`): Reconciles manual conductor counts against Computer Vision detections, detects anomalies, and generates real-time discrepancy alerts.
- `tripSummaryQueue` (`src/jobs/tripSummary.job.ts`): Aggregates end-of-trip metrics (total boarded, alighted, estimated revenue).
- `cleanupSnapshotsQueue` (`src/jobs/cleanupSnapshots.job.ts`): Automated retention maintenance for edge CV snapshot URLs.

---

## 📡 Real-Time WebSocket Events (Socket.IO)

- `vehicle:location`: Broadcasts live coordinates and heading of running vehicles.
- `passenger:update`: Broadcasts live boarding/alighting counts and vehicle occupancy changes.
- `trip:started`: Notifies dispatchers and operators when a trip commences.
- `trip:ended`: Broadcasts trip completion summaries and revenue metrics.
- `discrepancy:alert`: Fires high-priority alerts to dispatch operators when CV and manual counts deviate.
- `fare:collected`: Real-time fare audit tracking for conductors and fleet managers.

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js 20+
- PostgreSQL (with TimescaleDB extension recommended)
- Redis 6+

### 2. Installation
```bash
npm install
```

### 3. Environment Setup
```bash
cp .env.example .env
# Edit .env with your PostgreSQL, Redis, and JWT credentials
```

### 4. Database Setup & Seed
```bash
# Generate Prisma Client
npm run prisma:generate

# Run DB Migrations
npm run prisma:migrate

# Seed Demo Data (Admin, Operators, Drivers, Routes, Vehicles)
npm run prisma:seed
```

### 5. Running the Application
```bash
# Development (with live-reload)
npm run dev

# Production Build
npm run build
npm start
```

### 6. Running Tests & Linting
```bash
npm test
npm run lint
```
