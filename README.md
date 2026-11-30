# PasaHero

Dual-validated passenger monitoring and revenue protection platform for public transport vehicles (jeepneys, buses, UV Express), combining manual conductor input, edge computer vision verification, real-time GPS tracking, and role-based web dashboards.

## Project Structure

- `backend/` — Node.js + Express + TypeScript + Prisma + Socket.IO + Bull API server
- `web/` — Next.js 14 (App Router) Operator & Admin dashboard
- `mobile/` — Flutter 3.x Driver/Conductor offline-first mobile app
- `cv-module/` — Python + YOLOv8 + ByteTrack edge computer vision pipeline
- `docs/` — Architecture, API reference, setup guides, and prototype plan
- `infrastructure/` — Terraform, Kubernetes, and Nginx templates

## Local Development Setup

### Prerequisites

- Node.js 20+ and npm
- Docker & Docker Compose (for PostgreSQL 16 and Redis 7)
- Flutter 3.x (for `mobile/`)
- Python 3.11+ (for `cv-module/`)

### 1. Start Databases

```bash
docker compose up -d
```

### 2. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

The API server runs at `http://localhost:4000/api/v1`.

### 3. Web Dashboard Setup

```bash
cd web
cp .env.example .env
# Ensure NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1 and NEXT_PUBLIC_WS_URL=http://localhost:4000
npm install
npm run dev
```

The web dashboard runs at `http://localhost:3000`.

### 4. Mobile App Setup

```bash
cd mobile
flutter pub get
flutter run
```

### 5. CV Edge Module Setup (Phase 2)

```bash
cd cv-module
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```
