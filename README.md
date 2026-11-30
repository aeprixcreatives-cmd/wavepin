# PasaHero

Dual-validated passenger monitoring and revenue protection platform for public transport vehicles (jeepneys, buses, UV Express), combining manual conductor input, edge computer vision verification, real-time GPS tracking, and role-based web dashboards.

## Project Structure

- `backend/` — Node.js + Express + TypeScript + Prisma + Socket.IO + Bull API server (`http://localhost:4000`)
- `web/` — Next.js 14 (App Router) Operator & Admin dashboard (`http://localhost:3000`)
- `mobile/` — Flutter 3.x Driver/Conductor offline-first mobile app (Android APK or browser preview on `http://localhost:8085`)
- `cv-module/` — Python + YOLOv8 + ByteTrack edge computer vision pipeline *(Phase 2 — optional for prototype)*
- `docs/` — Architecture, API reference, setup guides, and prototype plan
- `infrastructure/` — Terraform, Kubernetes, and Nginx templates

---

## Local Development Setup

### Prerequisites

- **Node.js 20+** and **npm**
- **Docker** & **Docker Compose** (for PostgreSQL 16 and Redis 7)
- **Flutter 3.x** (to run `mobile/` on Android or in browser preview)
- **Python 3.11+** *(optional, for Phase 2 `cv-module/`)*

### 1. Start Databases (PostgreSQL + Redis)

```bash
docker compose up -d
# (or `sudo docker-compose up -d` if using standalone docker-compose)
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run dev
```

- API runs at `http://localhost:4000/api/v1`
- Health check: `http://localhost:4000/api/v1/health`

### 3. Web Dashboard Setup (Operator & Admin)

```bash
cd web
cp .env.example .env
npm install
npm run dev
```

- Web dashboard runs at `http://localhost:3000/login`

### 4. Mobile App Setup (Driver & Conductor)

**Option A — Browser Preview (Fastest, no Android phone/emulator needed):**

```bash
cd mobile
flutter pub get
flutter run -d web-server --web-port=8085 --web-hostname=127.0.0.1 \
  --dart-define=API_BASE_URL=http://localhost:4000/api/v1 \
  --dart-define=WS_URL=http://localhost:4000
```

Open `http://localhost:8085` in Chrome/Brave/Firefox (use DevTools mobile view `Ctrl+Shift+M`).

**Option B — Android Phone via USB:**

```bash
adb reverse tcp:4000 tcp:4000
cd mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:4000/api/v1 \
  --dart-define=WS_URL=http://127.0.0.1:4000
```

---

## Demo Accounts (Seeded Password: `PasaHero2024!`)

| Role | Email | Portal |
|---|---|---|
| **Admin** | `admin@pasahero.ph` | Web (`http://localhost:3000/login`) |
| **Operator** | `operator@pasahero.ph` | Web (`http://localhost:3000/login`) |
| **Driver** | `driver@pasahero.ph` | Mobile (`http://localhost:8085` or Android) |
| **Conductor** | `conductor@pasahero.ph` | Mobile (`http://localhost:8085` or Android) |
