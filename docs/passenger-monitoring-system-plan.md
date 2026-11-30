# 🚌 PasaHero — Passenger Monitoring & Validation System

> A dual-validated passenger monitoring platform for public transport vehicles, combining manual conductor input with computer-vision verification, role-based dashboards, GPS tracking, and revenue estimation.

---

## 1. System Overview

### 1.1 Problem Statement

Public transport operators (jeepneys, buses, UV express, etc.) lack reliable, real-time visibility into passenger counts, fare collection, and vehicle location. Manual counting is error-prone and susceptible to under-reporting, leading to revenue leakage and inaccurate ridership data.

### 1.2 Solution

**PasaHero** provides a dual-validation approach:

1. **Manual Input** — The driver/conductor taps to record passengers boarding/alighting and fare payments.
2. **Computer Vision** — An onboard camera uses a person-detection model to independently count passengers crossing the door threshold.

Both data streams are reconciled server-side, flagging discrepancies for the operator. Three role-based interfaces serve distinct user needs.

### 1.3 Key Features

| Feature | Description |
|---|---|
| Dual Passenger Validation | Manual + CV counting with discrepancy alerts |
| Role-Based Access | Operator, Driver/Conductor, Admin — each with tailored UI |
| Real-Time GPS Tracking | Live vehicle location on operator map |
| Revenue Estimation | Automatic income projection from passenger × fare rate |
| Fare Payment Tracking | Per-passenger paid/unpaid status |
| Trip History & Analytics | Daily, weekly, monthly ridership and income reports |
| Offline-First Mobile App | Works without connectivity; syncs when back online |
| Discrepancy Flagging | Automatic alerts when manual ≠ CV count |

---

## 2. User Roles & Access Matrix

```mermaid
graph TD
    A["Admin"] -->|Full Access| B["Manage Users"]
    A -->|Full Access| C["System Config"]
    A -->|Full Access| D["All Reports"]
    
    E["Operator"] -->|Read| F["Live Map & Vehicle Tracking"]
    E -->|Read| G["Real-Time Passenger Count"]
    E -->|Read| H["Total Passengers & Revenue"]
    E -->|Read| I["Discrepancy Alerts"]
    E -->|Manage| J["Assign Vehicles & Routes"]
    
    K["Driver / Conductor"] -->|Write| L["Tap Passenger In/Out"]
    K["Driver / Conductor"] -->|Write| M["Mark Fare as Paid"]
    K -->|Read| N["Current Onboard Count"]
    K -->|Read| O["Trip Totals"]
    K -->|Write| P["Start / End Trip"]
```

### 2.1 Role Details

#### 🛡️ Admin
- Create/edit/deactivate users (Operators, Drivers, Conductors)
- Configure fare rates per route/vehicle type
- Manage vehicles, routes, and CV camera settings
- View all analytics, audit logs, and system health
- Resolve flagged discrepancies

#### 📊 Operator
- **Live Map** — See all assigned vehicles in real time (GPS)
- **Passenger Dashboard** — Current onboard count per vehicle, total boarded/alighted per trip
- **Revenue Dashboard** — Estimated income = total passengers × fare rate; daily/weekly/monthly aggregations
- **Discrepancy Alerts** — Notifications when CV count ≠ manual count beyond a threshold
- Assign drivers/conductors to vehicles and routes

#### 🚐 Driver / Conductor
- **Tap Interface** — Large "+1 Board" / "-1 Alight" buttons for rapid manual counting
- **Fare Tracker** — Tap to mark a passenger as "Paid"; see paid vs unpaid count
- **Trip Controls** — Start Trip / End Trip; view trip summary
- **Onboard Counter** — Live display of current passengers on vehicle
- **Trip Totals** — Total boarded, total alighted, total paid for current trip

---

## 3. System Architecture

```mermaid
flowchart TD
    subgraph "On-Vehicle (Edge)"
        CAM["USB/IP Camera"] --> CV["CV Edge Module\n(Raspberry Pi / Jetson Nano)"]
        CV -->|WebSocket| MOBILE["Driver/Conductor\nMobile App (Flutter)"]
        GPS["GPS Module"] --> MOBILE
    end

    subgraph "Cloud Backend"
        API["REST + WebSocket API\n(Node.js / Express)"]
        DB[("PostgreSQL\n+ TimescaleDB")]
        REDIS["Redis\n(Pub/Sub + Cache)"]
        QUEUE["Bull Queue\n(CV Reconciliation)"]
        S3["Object Storage\n(CV Snapshots)"]
    end

    subgraph "Frontend Clients"
        OP_WEB["Operator Dashboard\n(React / Next.js)"]
        ADMIN_WEB["Admin Panel\n(React / Next.js)"]
    end

    MOBILE -->|HTTPS + WS| API
    CV -->|HTTPS| API
    API --> DB
    API --> REDIS
    API --> QUEUE
    QUEUE --> DB
    API --> S3
    OP_WEB -->|HTTPS + WS| API
    ADMIN_WEB -->|HTTPS + WS| API
```

### 3.1 Architecture Components

| Component | Technology | Purpose |
|---|---|---|
| **Mobile App** | Flutter (Dart) | Driver/Conductor interface; offline-first with local SQLite |
| **CV Edge Module** | Python + YOLOv8/v9 on Raspberry Pi 4 or Jetson Nano | Person detection & door-crossing counting |
| **Backend API** | Node.js + Express + Socket.IO | REST endpoints, WebSocket real-time events, auth |
| **Database** | PostgreSQL + TimescaleDB extension | Relational data + time-series passenger events |
| **Cache / Pub-Sub** | Redis | Real-time event distribution, session cache |
| **Job Queue** | Bull (Redis-backed) | Async CV-vs-manual reconciliation processing |
| **Object Storage** | MinIO / AWS S3 | CV snapshot frames for audit trail |
| **Operator Dashboard** | Next.js (React) | Web-based real-time map + analytics |
| **Admin Panel** | Next.js (React) | User management, system config |
| **Maps** | Leaflet + OpenStreetMap (or Google Maps) | GPS vehicle tracking visualization |

---

## 4. Computer Vision Pipeline

### 4.1 Architecture

```mermaid
sequenceDiagram
    participant Camera
    participant EdgeCV as CV Edge (Pi/Jetson)
    participant API as Backend API
    participant DB as Database

    Camera->>EdgeCV: Video stream (USB / RTSP)
    EdgeCV->>EdgeCV: YOLOv8 person detection
    EdgeCV->>EdgeCV: Track persons crossing door ROI
    EdgeCV->>EdgeCV: Classify direction (IN / OUT)
    EdgeCV->>API: POST /cv/event {vehicle_id, direction, timestamp, confidence, snapshot_url}
    API->>DB: Insert cv_passenger_event
    API->>API: Run reconciliation (compare manual vs CV)
    API-->>EdgeCV: ACK
```

### 4.2 CV Model Details

| Aspect | Detail |
|---|---|
| **Model** | YOLOv8n / YOLOv9t (nano/tiny for edge performance) |
| **Task** | Person detection + ByteTrack / DeepSORT multi-object tracking |
| **Door ROI** | A virtual line drawn across the vehicle door in the camera frame |
| **Direction** | Determined by tracking centroid crossing the ROI line (top→bottom = IN, bottom→top = OUT) |
| **Confidence Threshold** | ≥ 0.5 to count as valid detection |
| **Frame Rate** | Process every 3rd frame at 10 FPS effective |
| **Edge Hardware** | Raspberry Pi 4 (4GB+) with Coral USB Accelerator, or NVIDIA Jetson Nano |
| **Fallback** | If CV module is offline, system operates on manual-only mode and flags it |

### 4.3 Reconciliation Logic

```
Every T minutes (configurable, default: 5 min) OR at trip end:
  manual_count = SUM(manual boarding events) - SUM(manual alighting events)
  cv_count     = SUM(cv boarding events) - SUM(cv alighting events)
  discrepancy  = |manual_count - cv_count|

  IF discrepancy > THRESHOLD (default: 2):
    CREATE discrepancy_alert (vehicle_id, trip_id, manual_count, cv_count, timestamp)
    NOTIFY operator via WebSocket push + in-app notification
    
  Final authoritative count = WEIGHTED_AVERAGE(manual × 0.4, cv × 0.6)
    (CV weighted higher due to lower human error; configurable by admin)
```

---

## 5. Database Schema

```mermaid
erDiagram
    USERS {
        uuid id PK
        string email UK
        string password_hash
        enum role "admin | operator | driver | conductor"
        string full_name
        string phone
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    VEHICLES {
        uuid id PK
        string plate_number UK
        string vehicle_type "jeepney | bus | uv_express | van"
        int seat_capacity
        uuid operator_id FK
        boolean has_cv_module
        string cv_device_id
        boolean is_active
        timestamp created_at
    }

    ROUTES {
        uuid id PK
        string route_name
        string origin
        string destination
        decimal base_fare
        uuid operator_id FK
        boolean is_active
    }

    TRIPS {
        uuid id PK
        uuid vehicle_id FK
        uuid driver_id FK
        uuid conductor_id FK "nullable"
        uuid route_id FK
        timestamp start_time
        timestamp end_time "nullable"
        enum status "active | completed | cancelled"
        int manual_total_boarded
        int manual_total_alighted
        int cv_total_boarded
        int cv_total_alighted
        int final_passenger_count
        decimal estimated_revenue
        decimal actual_collected
    }

    PASSENGER_EVENTS {
        uuid id PK
        uuid trip_id FK
        enum source "manual | cv"
        enum direction "board | alight"
        timestamp event_time
        float cv_confidence "nullable"
        string cv_snapshot_url "nullable"
        boolean fare_paid "default false, manual only"
        decimal fare_amount "nullable"
    }

    GPS_LOGS {
        uuid id PK
        uuid vehicle_id FK
        uuid trip_id FK
        float latitude
        float longitude
        float speed_kmh
        float heading
        timestamp recorded_at
    }

    DISCREPANCY_ALERTS {
        uuid id PK
        uuid trip_id FK
        uuid vehicle_id FK
        int manual_count
        int cv_count
        int discrepancy
        enum severity "low | medium | high"
        enum status "open | acknowledged | resolved"
        string resolution_note "nullable"
        uuid resolved_by FK "nullable"
        timestamp created_at
        timestamp resolved_at "nullable"
    }

    FARE_CONFIG {
        uuid id PK
        uuid route_id FK
        string vehicle_type
        decimal fare_amount
        string fare_type "regular | student | senior | pwd"
        timestamp effective_from
        timestamp effective_to "nullable"
    }

    USERS ||--o{ VEHICLES : "operator owns"
    USERS ||--o{ TRIPS : "driver drives"
    VEHICLES ||--o{ TRIPS : "has"
    ROUTES ||--o{ TRIPS : "follows"
    TRIPS ||--o{ PASSENGER_EVENTS : "contains"
    TRIPS ||--o{ GPS_LOGS : "tracked by"
    TRIPS ||--o{ DISCREPANCY_ALERTS : "may trigger"
    ROUTES ||--o{ FARE_CONFIG : "has"
```

---

## 6. API Design

### 6.1 Authentication

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/register` | POST | Register new user (admin only) |
| `/api/auth/login` | POST | Login → JWT access + refresh tokens |
| `/api/auth/refresh` | POST | Refresh access token |
| `/api/auth/logout` | POST | Invalidate refresh token |
| `/api/auth/me` | GET | Get current user profile |

### 6.2 Vehicles

| Endpoint | Method | Roles | Description |
|---|---|---|---|
| `/api/vehicles` | GET | admin, operator | List vehicles |
| `/api/vehicles/:id` | GET | admin, operator | Vehicle details |
| `/api/vehicles` | POST | admin | Create vehicle |
| `/api/vehicles/:id` | PUT | admin | Update vehicle |
| `/api/vehicles/:id/location` | GET | operator | Latest GPS position |

### 6.3 Trips

| Endpoint | Method | Roles | Description |
|---|---|---|---|
| `/api/trips/start` | POST | driver, conductor | Start a new trip |
| `/api/trips/:id/end` | POST | driver, conductor | End active trip |
| `/api/trips/:id` | GET | all | Get trip details + totals |
| `/api/trips/active` | GET | operator | All currently active trips |
| `/api/trips/history` | GET | operator, admin | Trip history with filters |

### 6.4 Passenger Events

| Endpoint | Method | Roles | Description |
|---|---|---|---|
| `/api/events/manual` | POST | driver, conductor | Record manual board/alight |
| `/api/events/cv` | POST | cv_device | Record CV-detected event |
| `/api/events/fare` | POST | conductor | Mark passenger as paid |
| `/api/events/trip/:id` | GET | all | Get all events for a trip |
| `/api/events/trip/:id/summary` | GET | all | Aggregated trip counts |

### 6.5 Real-Time (WebSocket Events)

| Event | Direction | Payload | Subscriber |
|---|---|---|---|
| `vehicle:location` | Server → Client | `{vehicleId, lat, lng, speed}` | Operator |
| `passenger:update` | Server → Client | `{tripId, manualCount, cvCount, onboard}` | Operator, Driver |
| `trip:started` | Server → Client | `{tripId, vehicleId, route}` | Operator |
| `trip:ended` | Server → Client | `{tripId, summary}` | Operator |
| `discrepancy:alert` | Server → Client | `{tripId, manual, cv, severity}` | Operator, Admin |
| `fare:collected` | Server → Client | `{tripId, totalPaid, totalUnpaid}` | Driver, Conductor |

### 6.6 Analytics & Reports

| Endpoint | Method | Roles | Description |
|---|---|---|---|
| `/api/analytics/revenue` | GET | operator, admin | Revenue by day/week/month |
| `/api/analytics/ridership` | GET | operator, admin | Passenger counts over time |
| `/api/analytics/discrepancies` | GET | operator, admin | Discrepancy history & trends |
| `/api/analytics/vehicle/:id` | GET | operator, admin | Per-vehicle performance |

---

## 7. Tech Stack Summary

### 7.1 Backend

| Layer | Technology | Justification |
|---|---|---|
| Runtime | Node.js 20 LTS | Async I/O for real-time events |
| Framework | Express.js + Socket.IO | REST + WebSocket in one server |
| ORM | Prisma | Type-safe DB access, migrations |
| Auth | JWT (access + refresh tokens) + bcrypt | Stateless auth, secure passwords |
| Validation | Zod | Runtime request validation |
| Queue | Bull + Redis | Async reconciliation jobs |
| Logging | Winston + Morgan | Structured logging |
| Testing | Jest + Supertest | Unit + integration tests |

### 7.2 Frontend — Operator & Admin (Web)

| Layer | Technology | Justification |
|---|---|---|
| Framework | Next.js 14 (App Router) | SSR + React + API routes |
| UI Library | shadcn/ui + Tailwind CSS | Rapid, accessible UI components |
| State | Zustand | Lightweight global state |
| Maps | react-leaflet + OpenStreetMap | Free, real-time vehicle map |
| Charts | Recharts | Revenue & ridership charts |
| Real-Time | socket.io-client | WebSocket subscriptions |
| Auth | NextAuth.js | Session management |

### 7.3 Mobile — Driver / Conductor

| Layer | Technology | Justification |
|---|---|---|
| Framework | Flutter 3.x | Cross-platform (Android primary, iOS optional) |
| State | Riverpod | Reactive state management |
| Local DB | SQLite (sqflite) | Offline-first event storage |
| Networking | Dio + Socket.IO client | REST + WebSocket |
| GPS | geolocator | Background location tracking |
| Sync | Custom sync engine | Queue events, sync when online |

### 7.4 Computer Vision (Edge)

| Layer | Technology | Justification |
|---|---|---|
| Language | Python 3.11 | ML ecosystem |
| Detection | Ultralytics YOLOv8n | Lightweight, accurate person detection |
| Tracking | ByteTrack | Fast multi-object tracking |
| Inference | ONNX Runtime / TensorRT | Optimized edge inference |
| Camera | OpenCV | Video capture and processing |
| Communication | HTTPX + WebSocket | Send events to backend |
| Hardware | Raspberry Pi 4 + Coral USB / Jetson Nano | Affordable edge AI |

---

## 8. Project File Structure

```
pasahero/
├── README.md
├── docker-compose.yml                    # Full stack local development
├── docker-compose.prod.yml               # Production deployment
├── .github/
│   └── workflows/
│       ├── ci-backend.yml                # Backend CI/CD
│       ├── ci-web.yml                    # Web dashboard CI/CD
│       ├── ci-mobile.yml                 # Flutter CI/CD
│       └── ci-cv.yml                     # CV module CI/CD
│
├── backend/                              # ── Node.js API Server ──
│   ├── package.json
│   ├── tsconfig.json
│   ├── Dockerfile
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma                 # Database schema
│   │   ├── seed.ts                       # Seed data (demo users, routes, fares)
│   │   └── migrations/                   # Auto-generated migrations
│   ├── src/
│   │   ├── index.ts                      # Entry point, server bootstrap
│   │   ├── app.ts                        # Express app setup
│   │   ├── socket.ts                     # Socket.IO setup and event handlers
│   │   ├── config/
│   │   │   ├── env.ts                    # Environment variable validation
│   │   │   ├── database.ts               # Prisma client singleton
│   │   │   └── redis.ts                  # Redis connection
│   │   ├── middleware/
│   │   │   ├── auth.ts                   # JWT verification middleware
│   │   │   ├── rbac.ts                   # Role-based access control
│   │   │   ├── validate.ts               # Zod request validation
│   │   │   ├── rateLimiter.ts            # API rate limiting
│   │   │   └── errorHandler.ts           # Global error handler
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.routes.ts
│   │   │   │   ├── auth.schema.ts        # Zod schemas
│   │   │   │   └── auth.test.ts
│   │   │   ├── users/
│   │   │   │   ├── users.controller.ts
│   │   │   │   ├── users.service.ts
│   │   │   │   ├── users.routes.ts
│   │   │   │   ├── users.schema.ts
│   │   │   │   └── users.test.ts
│   │   │   ├── vehicles/
│   │   │   │   ├── vehicles.controller.ts
│   │   │   │   ├── vehicles.service.ts
│   │   │   │   ├── vehicles.routes.ts
│   │   │   │   ├── vehicles.schema.ts
│   │   │   │   └── vehicles.test.ts
│   │   │   ├── routes/
│   │   │   │   ├── routes.controller.ts
│   │   │   │   ├── routes.service.ts
│   │   │   │   ├── routes.routes.ts
│   │   │   │   ├── routes.schema.ts
│   │   │   │   └── routes.test.ts
│   │   │   ├── trips/
│   │   │   │   ├── trips.controller.ts
│   │   │   │   ├── trips.service.ts
│   │   │   │   ├── trips.routes.ts
│   │   │   │   ├── trips.schema.ts
│   │   │   │   └── trips.test.ts
│   │   │   ├── passenger-events/
│   │   │   │   ├── events.controller.ts
│   │   │   │   ├── events.service.ts
│   │   │   │   ├── events.routes.ts
│   │   │   │   ├── events.schema.ts
│   │   │   │   └── events.test.ts
│   │   │   ├── cv/
│   │   │   │   ├── cv.controller.ts      # Receive CV events from edge devices
│   │   │   │   ├── cv.service.ts
│   │   │   │   ├── cv.routes.ts
│   │   │   │   ├── cv.schema.ts
│   │   │   │   └── cv.test.ts
│   │   │   ├── gps/
│   │   │   │   ├── gps.controller.ts
│   │   │   │   ├── gps.service.ts
│   │   │   │   ├── gps.routes.ts
│   │   │   │   └── gps.test.ts
│   │   │   ├── analytics/
│   │   │   │   ├── analytics.controller.ts
│   │   │   │   ├── analytics.service.ts
│   │   │   │   ├── analytics.routes.ts
│   │   │   │   └── analytics.test.ts
│   │   │   └── discrepancies/
│   │   │       ├── discrepancies.controller.ts
│   │   │       ├── discrepancies.service.ts
│   │   │       ├── discrepancies.routes.ts
│   │   │       └── discrepancies.test.ts
│   │   ├── jobs/
│   │   │   ├── reconciliation.job.ts     # CV vs Manual comparison worker
│   │   │   ├── tripSummary.job.ts        # End-of-trip aggregation
│   │   │   └── cleanupSnapshots.job.ts   # Remove old CV snapshots
│   │   ├── utils/
│   │   │   ├── logger.ts                 # Winston logger config
│   │   │   ├── jwt.ts                    # Token generation/verification
│   │   │   ├── pagination.ts             # Cursor/offset pagination helper
│   │   │   └── reconciliation.ts         # Reconciliation algorithm
│   │   └── types/
│   │       ├── express.d.ts              # Express type augmentation
│   │       ├── socket.d.ts               # Socket.IO event types
│   │       └── enums.ts                  # Shared enums
│   └── jest.config.ts
│
├── web/                                  # ── Next.js Operator & Admin Dashboard ──
│   ├── package.json
│   ├── next.config.js
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── Dockerfile
│   ├── .env.example
│   ├── public/
│   │   ├── logo.svg
│   │   └── icons/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx                # Root layout (auth provider, theme)
│   │   │   ├── page.tsx                  # Landing / redirect
│   │   │   ├── login/
│   │   │   │   └── page.tsx              # Login page
│   │   │   ├── (operator)/               # Operator route group
│   │   │   │   ├── layout.tsx            # Operator sidebar layout
│   │   │   │   ├── dashboard/
│   │   │   │   │   └── page.tsx          # Overview: fleet summary cards
│   │   │   │   ├── live-map/
│   │   │   │   │   └── page.tsx          # Real-time vehicle map
│   │   │   │   ├── vehicles/
│   │   │   │   │   ├── page.tsx          # Vehicle list with live counts
│   │   │   │   │   └── [id]/
│   │   │   │   │       └── page.tsx      # Single vehicle detail + history
│   │   │   │   ├── trips/
│   │   │   │   │   ├── page.tsx          # Active + past trips table
│   │   │   │   │   └── [id]/
│   │   │   │   │       └── page.tsx      # Trip detail: timeline, events, map
│   │   │   │   ├── revenue/
│   │   │   │   │   └── page.tsx          # Revenue charts & estimates
│   │   │   │   ├── alerts/
│   │   │   │   │   └── page.tsx          # Discrepancy alerts list
│   │   │   │   └── reports/
│   │   │   │       └── page.tsx          # Downloadable reports
│   │   │   └── (admin)/                  # Admin route group
│   │   │       ├── layout.tsx            # Admin sidebar layout
│   │   │       ├── users/
│   │   │       │   ├── page.tsx          # User management CRUD
│   │   │       │   └── [id]/
│   │   │       │       └── page.tsx      # User detail / edit
│   │   │       ├── fare-config/
│   │   │       │   └── page.tsx          # Fare rate configuration
│   │   │       ├── vehicles/
│   │   │       │   └── page.tsx          # Vehicle CRUD + CV device pairing
│   │   │       ├── routes/
│   │   │       │   └── page.tsx          # Route management
│   │   │       ├── system/
│   │   │       │   └── page.tsx          # System settings, CV thresholds
│   │   │       └── audit-log/
│   │   │           └── page.tsx          # Audit trail viewer
│   │   ├── components/
│   │   │   ├── ui/                       # shadcn/ui components
│   │   │   │   ├── button.tsx
│   │   │   │   ├── card.tsx
│   │   │   │   ├── data-table.tsx
│   │   │   │   ├── dialog.tsx
│   │   │   │   ├── badge.tsx
│   │   │   │   └── ...
│   │   │   ├── layout/
│   │   │   │   ├── sidebar.tsx
│   │   │   │   ├── header.tsx
│   │   │   │   ├── nav-links.tsx
│   │   │   │   └── mobile-nav.tsx
│   │   │   ├── maps/
│   │   │   │   ├── vehicle-map.tsx       # Leaflet map with vehicle markers
│   │   │   │   ├── vehicle-marker.tsx    # Custom marker with passenger badge
│   │   │   │   └── route-polyline.tsx    # Route path overlay
│   │   │   ├── charts/
│   │   │   │   ├── revenue-chart.tsx     # Daily/weekly revenue line chart
│   │   │   │   ├── ridership-chart.tsx   # Passenger count bar chart
│   │   │   │   └── discrepancy-chart.tsx # Discrepancy trend chart
│   │   │   ├── dashboard/
│   │   │   │   ├── stat-card.tsx         # KPI summary card
│   │   │   │   ├── vehicle-card.tsx      # Vehicle status mini-card
│   │   │   │   ├── active-trips.tsx      # Active trip list widget
│   │   │   │   └── alert-feed.tsx        # Live discrepancy alert feed
│   │   │   └── trips/
│   │   │       ├── trip-timeline.tsx     # Event-by-event trip timeline
│   │   │       ├── passenger-chart.tsx   # Onboard count over time
│   │   │       └── trip-summary.tsx      # Final trip statistics
│   │   ├── hooks/
│   │   │   ├── useSocket.ts             # Socket.IO connection hook
│   │   │   ├── useVehicleLocation.ts    # Subscribe to vehicle GPS updates
│   │   │   ├── usePassengerCount.ts     # Subscribe to passenger updates
│   │   │   └── useAuth.ts              # Auth state hook
│   │   ├── lib/
│   │   │   ├── api.ts                   # Axios instance + interceptors
│   │   │   ├── socket.ts               # Socket.IO client singleton
│   │   │   ├── auth.ts                 # NextAuth config
│   │   │   └── utils.ts               # Format helpers
│   │   ├── stores/
│   │   │   ├── vehicleStore.ts         # Zustand vehicle state
│   │   │   ├── tripStore.ts            # Zustand trip state
│   │   │   └── alertStore.ts           # Zustand alert state
│   │   └── types/
│   │       ├── api.ts                  # API response types
│   │       ├── vehicle.ts
│   │       ├── trip.ts
│   │       └── user.ts
│   └── __tests__/
│       ├── dashboard.test.tsx
│       └── live-map.test.tsx
│
├── mobile/                               # ── Flutter Driver/Conductor App ──
│   ├── pubspec.yaml
│   ├── analysis_options.yaml
│   ├── android/
│   ├── ios/
│   ├── lib/
│   │   ├── main.dart                     # App entry point
│   │   ├── app.dart                      # MaterialApp + routing config
│   │   ├── config/
│   │   │   ├── constants.dart            # API URLs, thresholds
│   │   │   ├── theme.dart                # App theme (large touch targets)
│   │   │   └── routes.dart               # Named route definitions
│   │   ├── models/
│   │   │   ├── user.dart
│   │   │   ├── trip.dart
│   │   │   ├── passenger_event.dart
│   │   │   ├── vehicle.dart
│   │   │   └── sync_queue_item.dart      # Offline sync queue model
│   │   ├── providers/                    # Riverpod providers
│   │   │   ├── auth_provider.dart
│   │   │   ├── trip_provider.dart
│   │   │   ├── passenger_provider.dart
│   │   │   ├── gps_provider.dart
│   │   │   ├── sync_provider.dart
│   │   │   └── socket_provider.dart
│   │   ├── services/
│   │   │   ├── api_service.dart          # Dio HTTP client
│   │   │   ├── auth_service.dart         # Login, token storage
│   │   │   ├── socket_service.dart       # Socket.IO connection
│   │   │   ├── gps_service.dart          # Background GPS tracking
│   │   │   ├── sync_service.dart         # Offline queue → server sync
│   │   │   ├── local_db_service.dart     # SQLite operations
│   │   │   └── notification_service.dart # Local notifications
│   │   ├── screens/
│   │   │   ├── login_screen.dart
│   │   │   ├── home_screen.dart          # Main conductor dashboard
│   │   │   ├── trip/
│   │   │   │   ├── active_trip_screen.dart   # ★ Main counting interface
│   │   │   │   ├── start_trip_screen.dart    # Select route, start trip
│   │   │   │   ├── trip_summary_screen.dart  # End-of-trip results
│   │   │   │   └── trip_history_screen.dart  # Past trips list
│   │   │   ├── passenger/
│   │   │   │   ├── counter_widget.dart       # Big +1/-1 buttons
│   │   │   │   ├── fare_tracker_widget.dart  # Mark paid/unpaid
│   │   │   │   └── passenger_list.dart       # Current onboard list
│   │   │   └── settings/
│   │   │       └── settings_screen.dart      # Profile, CV status, sync status
│   │   ├── widgets/
│   │   │   ├── big_counter_button.dart   # Large tactile +/- button
│   │   │   ├── onboard_display.dart      # Current passenger count display
│   │   │   ├── trip_stat_card.dart       # Mini stat card
│   │   │   ├── sync_indicator.dart       # Online/offline sync status
│   │   │   ├── cv_status_badge.dart      # CV module connection status
│   │   │   └── fare_chip.dart            # Paid/unpaid indicator chip
│   │   ├── database/
│   │   │   ├── app_database.dart         # SQLite schema & helpers
│   │   │   └── migrations/              # Local DB schema migrations
│   │   └── utils/
│   │       ├── formatters.dart           # Currency, time formatters
│   │       └── connectivity.dart         # Network status checker
│   └── test/
│       ├── providers/
│       ├── services/
│       └── widgets/
│
├── cv-module/                            # ── Computer Vision Edge Software ──
│   ├── requirements.txt
│   ├── Dockerfile                        # Edge container for Pi/Jetson
│   ├── setup.sh                          # Hardware setup script
│   ├── config.yaml                       # Camera, ROI, model, API config
│   ├── src/
│   │   ├── main.py                       # Entry point: start pipeline
│   │   ├── camera.py                     # Camera capture (USB / RTSP)
│   │   ├── detector.py                   # YOLOv8 person detection
│   │   ├── tracker.py                    # ByteTrack multi-object tracking
│   │   ├── counter.py                    # ROI line crossing → IN/OUT events
│   │   ├── api_client.py                 # Send events to backend API
│   │   ├── snapshot.py                   # Capture & compress frame snapshots
│   │   ├── health.py                     # Health check endpoint (Flask)
│   │   └── utils/
│   │       ├── roi_config.py             # ROI line configuration tool
│   │       ├── visualization.py          # Debug: draw bounding boxes + ROI
│   │       └── logger.py                 # Structured logging
│   ├── models/
│   │   ├── yolov8n.pt                    # Pre-trained model weights
│   │   └── yolov8n.onnx                  # ONNX export for edge inference
│   ├── tools/
│   │   ├── calibrate_roi.py              # Interactive ROI calibration tool
│   │   ├── test_camera.py                # Camera connectivity test
│   │   └── benchmark.py                  # FPS benchmark on target hardware
│   └── tests/
│       ├── test_detector.py
│       ├── test_counter.py
│       └── test_data/                    # Sample frames for testing
│
├── docs/                                 # ── Documentation ──
│   ├── architecture.md                   # System architecture overview
│   ├── api-reference.md                  # Full API documentation
│   ├── deployment.md                     # Deployment guide
│   ├── cv-setup.md                       # CV hardware & software setup
│   ├── user-guide-operator.md            # Operator dashboard guide
│   ├── user-guide-conductor.md           # Driver/conductor app guide
│   └── troubleshooting.md               # Common issues & solutions
│
└── infrastructure/                       # ── DevOps & Infrastructure ──
    ├── terraform/                        # Cloud provisioning (optional)
    │   ├── main.tf
    │   ├── variables.tf
    │   └── outputs.tf
    ├── k8s/                              # Kubernetes manifests (optional)
    │   ├── backend-deployment.yaml
    │   ├── web-deployment.yaml
    │   └── redis-deployment.yaml
    └── nginx/
        └── nginx.conf                    # Reverse proxy config
```

---

## 9. UI/UX Wireframes (Descriptions)

### 9.1 Operator Dashboard (Web)

```
┌──────────────────────────────────────────────────────────────────────┐
│  🚌 PasaHero          Dashboard  Live Map  Vehicles  Revenue  Alerts │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  ┌──────────────────┐ │
│  │ 🚐 12    │  │ 👥 347   │  │ 💰 ₱14,228   │  │ ⚠️ 3 Alerts     │ │
│  │ Active   │  │ Total    │  │ Est. Revenue │  │ Open             │ │
│  │ Vehicles │  │ Riders   │  │ Today        │  │ Discrepancies    │ │
│  └──────────┘  └──────────┘  └──────────────┘  └──────────────────┘ │
│                                                                      │
│  ┌────────────────────────────────┐ ┌──────────────────────────────┐ │
│  │          LIVE MAP              │ │  Active Trips                │ │
│  │  🚐 ← Vehicle markers with    │ │  ┌────────────────────────┐  │ │
│  │      passenger count badges    │ │  │ 🚐 ABC-1234  Route 1  │  │ │
│  │                                │ │  │ 👥 23 onboard │ ₱920  │  │ │
│  │  [OpenStreetMap tiles]         │ │  ├────────────────────────┤  │ │
│  │                                │ │  │ 🚐 XYZ-5678  Route 3  │  │ │
│  │                                │ │  │ 👥 15 onboard │ ₱600  │  │ │
│  │                                │ │  ├────────────────────────┤  │ │
│  │                                │ │  │ 🚐 DEF-9012  Route 1  │  │ │
│  │                                │ │  │ 👥 8 onboard  │ ₱320  │  │ │
│  └────────────────────────────────┘ └──────────────────────────────┘ │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────────┐│
│  │  Revenue Chart (Last 7 Days)                                     ││
│  │  📊 [Bar/Line chart showing daily revenue trend]                 ││
│  └──────────────────────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────────────────┘
```

### 9.2 Driver/Conductor Mobile App

```
┌─────────────────────────┐
│  🚐 Route: Cubao-Monumento │
│  Trip #1247  ⏱ 02:34:12  │
├─────────────────────────┤
│                           │
│    Currently Onboard      │
│    ┌─────────────────┐    │
│    │                 │    │
│    │       23        │    │
│    │   passengers    │    │
│    └─────────────────┘    │
│                           │
│  CV Count: 24  ⚠️ +1     │
│                           │
│  ┌──────────┐ ┌─────────┐│
│  │          │ │         ││
│  │   ➕ +1  │ │  ➖ -1  ││
│  │  BOARD   │ │ ALIGHT  ││
│  │          │ │         ││
│  └──────────┘ └─────────┘│
│                           │
│  ┌──────────────────────┐ │
│  │  💰 Mark as PAID     │ │
│  └──────────────────────┘ │
│                           │
├─────────────────────────┤
│ Total Boarded:    47      │
│ Total Alighted:   24      │
│ Total Paid:       45 ✅   │
│ Unpaid:            2 ❌   │
│ Est. Revenue:  ₱1,880     │
├─────────────────────────┤
│  [🔴 End Trip]            │
└─────────────────────────┘
```

---

## 10. Data Flow — Complete Lifecycle

```mermaid
sequenceDiagram
    actor D as Driver/Conductor
    participant M as Mobile App
    participant API as Backend API
    participant DB as Database
    participant CV as CV Edge Module
    participant WS as WebSocket
    actor O as Operator

    D->>M: Start Trip (select route)
    M->>API: POST /trips/start
    API->>DB: INSERT trip (status: active)
    API->>WS: Emit trip:started
    WS-->>O: 🔔 New trip started

    loop For each passenger
        par Manual Entry
            D->>M: Tap "+1 Board"
            M->>API: POST /events/manual {direction: board}
            API->>DB: INSERT passenger_event (source: manual)
        and CV Detection
            CV->>CV: Detect person crossing IN
            CV->>API: POST /cv/event {direction: board, confidence: 0.92}
            API->>DB: INSERT passenger_event (source: cv)
        end
        API->>API: Update trip running totals
        API->>WS: Emit passenger:update
        WS-->>O: 📊 Updated count
        WS-->>M: 📊 Updated count
    end

    D->>M: Tap "Mark Paid"
    M->>API: POST /events/fare {paid: true, amount: 13}
    API->>DB: UPDATE passenger_event (fare_paid: true)

    Note over API: Every 5 minutes
    API->>API: Run reconciliation job
    alt Discrepancy > threshold
        API->>DB: INSERT discrepancy_alert
        API->>WS: Emit discrepancy:alert
        WS-->>O: ⚠️ Alert!
    end

    D->>M: End Trip
    M->>API: POST /trips/:id/end
    API->>DB: UPDATE trip (status: completed, totals)
    API->>WS: Emit trip:ended {summary}
    WS-->>O: 📋 Trip completed with summary
```

---

## 11. Security & Authorization

### 11.1 Authentication Flow

1. User logs in via `/api/auth/login` with email + password
2. Server returns JWT access token (15 min expiry) + refresh token (7 day expiry)
3. Access token sent in `Authorization: Bearer <token>` header
4. CV edge devices authenticate with pre-shared API keys (`X-Device-Key` header)

### 11.2 Role-Based Access Control (RBAC)

```typescript
// middleware/rbac.ts
const permissions = {
  admin:     ['*'],  // All permissions
  operator:  ['vehicles:read', 'trips:read', 'analytics:read', 
              'alerts:read', 'alerts:resolve', 'users:assign'],
  driver:    ['trips:write', 'events:write', 'trips:read:own'],
  conductor: ['trips:write', 'events:write', 'fares:write', 'trips:read:own'],
  cv_device: ['cv:write']  // Edge device service account
};
```

### 11.3 Data Isolation

- Drivers/Conductors can only see their own trips
- Operators can only see vehicles assigned to them
- Admin has global visibility
- All API endpoints enforce ownership checks

---

## 12. Offline-First Strategy (Mobile)

```mermaid
stateDiagram-v2
    [*] --> Online

    Online --> Offline : Network lost
    Offline --> Online : Network restored

    state Online {
        [*] --> DirectSync
        DirectSync : Events sent to API immediately
        DirectSync : GPS streamed via WebSocket
    }

    state Offline {
        [*] --> LocalQueue
        LocalQueue : Events saved to SQLite queue
        LocalQueue : GPS logs cached locally
        LocalQueue --> PendingSync : Queue grows
        PendingSync : Badge shows pending count
    }

    Online --> SyncDrain : Drain local queue
    SyncDrain : POST queued events in batch
    SyncDrain : Resolve conflicts (server timestamp wins)
    SyncDrain --> Online : Queue empty
```

> [!IMPORTANT]
> The mobile app must function fully offline. All passenger boarding/alighting events and fare markings are stored locally in SQLite and synced to the server when connectivity returns. The UI remains fully responsive regardless of network state.

---

## 13. Deployment Strategy

### 13.1 Cloud Infrastructure

| Service | Hosting | Notes |
|---|---|---|
| Backend API | Railway / Render / AWS ECS | Auto-scaling, managed |
| PostgreSQL | Supabase / AWS RDS | Managed, with backups |
| Redis | Upstash / AWS ElastiCache | Managed, serverless |
| Web Dashboard | Vercel | Edge deployment for Next.js |
| Object Storage | AWS S3 / Cloudflare R2 | CV snapshots |
| Domain + SSL | Cloudflare | CDN + DDoS protection |

### 13.2 Edge Deployment (CV Module)

| Aspect | Detail |
|---|---|
| OS | Raspberry Pi OS Lite (64-bit) or JetPack |
| Container | Docker on the edge device |
| Updates | Remote OTA via balena.io or custom SSH pipeline |
| Monitoring | Health endpoint polled by backend every 60s |
| Power | Vehicle 12V → 5V USB adapter, with UPS battery backup |

### 13.3 Recommended Phase Plan

```mermaid
flowchart LR
    P1["Phase 1\n(MVP — 8 weeks)"] --> P2["Phase 2\n(+ 4 weeks)"] --> P3["Phase 3\n(+ 4 weeks)"] --> P4["Phase 4\n(Ongoing)"]

    P1 --- P1D["• Auth + RBAC\n• Driver/Conductor app\n  (manual counting + fares)\n• Operator web dashboard\n  (live counts + map)\n• GPS tracking\n• Basic revenue estimation"]

    P2 --- P2D["• CV module integration\n• Dual validation +\n  reconciliation engine\n• Discrepancy alerts\n• Offline sync for mobile"]

    P3 --- P3D["• Admin panel\n• Advanced analytics\n  & reports\n• Fare configuration\n• Trip history & audit logs\n• Push notifications"]

    P4 --- P4D["• ML model fine-tuning\n• Predictive analytics\n• Route optimization\n• Passenger heatmaps\n• Payment integration\n  (GCash/Maya)"]
```

---

## 14. Estimated Cost (Monthly, Small Fleet: 10 Vehicles)

| Item | Cost Estimate |
|---|---|
| Cloud hosting (backend + DB + Redis) | ₱2,000–5,000 / month |
| Vercel (web dashboard) | Free tier (hobby) |
| Object storage (CV snapshots) | ₱500–1,000 / month |
| Edge hardware per vehicle (one-time) | ₱5,000–8,000 × 10 = ₱50,000–80,000 |
| Camera per vehicle (one-time) | ₱1,500–3,000 × 10 = ₱15,000–30,000 |
| **Total monthly operating** | **~₱3,000–6,000** |
| **Total one-time hardware** | **~₱65,000–110,000** |

---

## 15. Key Design Decisions & Trade-offs

| Decision | Rationale |
|---|---|
| **Flutter** for mobile | Cross-platform; single codebase for Android + iOS; great offline support |
| **Next.js** for web | SSR for fast initial load; React ecosystem; API routes as BFF if needed |
| **PostgreSQL + TimescaleDB** | Relational integrity for core data + time-series optimization for events/GPS |
| **YOLOv8n** (nano) | Best accuracy/speed trade-off for edge hardware; runs at 15+ FPS on Pi 4 + Coral |
| **WebSocket (Socket.IO)** | Real-time updates critical for live map and passenger counts |
| **CV weighted at 0.6** | Less susceptible to human error/fraud; configurable per admin preference |
| **Offline-first mobile** | Vehicles pass through dead zones; operations cannot pause for connectivity |
| **Modular monorepo** | Single repo simplifies development; can split later if team grows |

> [!TIP]
> Start with Phase 1 (manual-only MVP) to validate the product with real operators and conductors before investing in the CV hardware. The architecture is designed so CV is an additive layer, not a prerequisite.
