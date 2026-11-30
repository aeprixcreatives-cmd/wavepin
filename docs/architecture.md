# PasaHero System Architecture

PasaHero is an intelligent, dual-validated passenger monitoring and revenue protection platform for public transit networks (jeepneys, city buses, and shuttles). It integrates edge computer vision with conductor mobile reporting and cloud analytics to deliver audit-grade transit intelligence.

---

## 1. Architectural Philosophy: Dual-Validation

Traditional passenger counting either relies on prone-to-error manual conductor ticketing or standalone optical sensors without conductor reconciliation. PasaHero pairs:

1. **Physical Ground Truth (Conductor Mobile App):** Tactile, rapid logging of passenger boarding/alighting and fare ticket issuance.
2. **Automated Auditing (Edge Computer Vision):** High-speed overhead door vestibule tracking using YOLOv8 and ByteTrack to compute entering and exiting passenger events.

The cloud backend computes running variance across both streams in real-time, detecting leakage, missed fare collections, or capacity limit violations.

```mermaid
graph TD
    subgraph "Vehicle Edge"
        CAM["Overhead Wide-Angle Camera"] --> CV["Edge CV Module (YOLOv8 + ByteTrack)"]
        COND["Driver / Conductor"] --> APP["Mobile App (Flutter + SQLite)"]
        GPS["GPS Receiver"] --> APP
        CV --> |"CV Board/Alight Events + Snapshots"| REST_API["Backend REST API"]
        APP --> |"Manual Counts, Fares, GPS"| REST_API
    end

    subgraph "Cloud Infrastructure"
        REST_API --> ENGINE["Discrepancy & Validation Engine"]
        REDIS["Redis & BullMQ"] <--> ENGINE
        ENGINE --> PG[("PostgreSQL + TimescaleDB")]
        ENGINE --> SIO["Socket.IO Gateway"]
    end

    subgraph "Web Clients"
        SIO --> |"Real-time Telemetry & Alerts"| OP["Operator Dashboard (Next.js 14)"]
        PG --> |"Analytics & Reports"| OP
    end
```

---

## 2. System Components

### 2.1 Edge Computer Vision Module (`cv-module`)
- **Hardware:** Raspberry Pi 4/5 (4GB+), NVIDIA Jetson Orin Nano, or x86 Edge Box.
- **Camera:** 1080p wide-angle (120°-160° FOV) overhead camera looking vertically down at door thresholds.
- **Inference Pipeline:**
  - **Frame Capture:** OpenCV V4L2 threaded frame buffer.
  - **Detector:** YOLOv8n (nano) quantized for edge acceleration (ONNX / TensorRT).
  - **Tracker:** ByteTrack with Kalman filtering to maintain person identities across frames.
  - **Counter:** Directional ROI boundary line crossing with hysteresis deadbands (`IN` = Boarding, `OUT` = Alighting).
  - **Health Daemon:** Lightweight Flask health endpoint (`/health`, port 8080) for uptime telemetry.

### 2.2 Conductor & Driver Mobile Application (`mobile`)
- **Framework:** Flutter 3.x (Dart), Riverpod state management.
- **Offline First:** Local SQLite (`sqflite`) event logging with automated background sync via Dio.
- **Location Tracking:** Background GPS capture using `geolocator` transmitting lat/long/speed/heading.
- **User Interface:** Large-button tactile counter interface designed for high-vibration vehicle cabins.

### 2.3 Central Backend Service (`backend`)
- **Runtime:** Node.js 20+ with Express, TypeScript, and Prisma ORM.
- **Real-Time Layer:** Socket.IO server broadcasting vehicle locations, passenger updates, and alerts.
- **Queue & Async Workers:** BullMQ powered by Redis for async processing of discrepancy alerts, GPS trace batching, and daily revenue reconciliation.
- **Database:**
  - **PostgreSQL:** Relational schemas for users, vehicles, routes, trips, fare matrices.
  - **TimescaleDB:** Hypertables for time-series tables: `passenger_events` and `gps_logs`.

### 2.4 Operator Web Dashboard (`web`)
- **Framework:** Next.js 14 (App Router), React Server Components, TypeScript.
- **UI System:** shadcn/ui, Tailwind CSS, Lucide Icons.
- **State & Data Visualization:** Zustand for client store, Recharts for analytics, React-Leaflet for live multi-vehicle fleet tracking.

---

## 3. Data Flow & Processing Lifecycles

### 3.1 Passenger Boarding & Discrepancy Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Passenger
    participant CV as Edge CV Module
    actor Conductor
    participant App as Conductor Mobile
    participant Backend as Backend Engine
    participant Redis as Redis / BullMQ
    participant Operator as Web Dashboard

    Passenger->>CV: Steps through door threshold
    CV->>CV: Centroid crosses ROI line (Direction: IN)
    CV->>Backend: POST /events/cv (EventType: BOARD, TrackId: 104)

    Passenger->>Conductor: Pays Cash Fare
    Conductor->>App: Taps [+ Board] & Selects Fare
    App->>Backend: POST /events/manual (Type: BOARD) & POST /events/fare

    Backend->>Redis: Enqueue validation job (TripId, Window: 30s)
    Note over Backend,Redis: Compare CV boarded count vs Conductor boarded count
    
    alt Discrepancy Exceeds Delta Threshold (> 3 passengers)
        Redis->>Backend: Generate DiscrepancyAlert
        Backend->>Operator: Socket.IO emit ("discrepancy:alert", alertData)
        Operator->>Operator: Highlight vehicle & show snapshot audit
    else Counts Match Within Tolerance
        Backend->>Operator: Socket.IO emit ("passenger:update", summaryData)
    end
```

### 3.2 GPS Tracking & Geo-Log Ingestion
1. Mobile app polls GPS at 1-second intervals.
2. If vehicle moves > 10 meters, location is appended to local buffer.
3. Every 5 seconds, mobile flushes coordinates to `POST /gps/location`.
4. Backend writes to TimescaleDB `gps_logs` hypertable and broadcasts `vehicle:location` to operators viewing active fleet routes.

---

## 4. Database Entities & Relationships

| Entity | Description | Table Type |
| :--- | :--- | :--- |
| `users` | System credentials and roles (ADMIN, OPERATOR, CONDUCTOR, DRIVER) | Standard Relational |
| `vehicles` | Fleet inventory, plate numbers, seating capacity, assigned hardware key | Relational |
| `routes` | Public transit line corridors, origins, destinations, checkpoints | Relational |
| `trips` | Active or historical journey instances tying vehicle, driver, and route | Relational |
| `passenger_events` | Granular board/alight timestamps from both CV and Manual sources | TimescaleDB Hypertable |
| `gps_logs` | High-frequency telemetry coordinate logs | TimescaleDB Hypertable |
| `discrepancy_alerts` | Audit records triggered when manual and CV tallies diverge | Relational |
| `fare_config` | Route-specific fare matrices (base fare, per-km rates, discounts) | Relational |

---

## 5. Security & Device Trust

- **Operator & Conductor Auth:** JWT Access Tokens (15 min lifespan) with HttpOnly secure refresh cookies.
- **Edge CV Device Auth:** Pre-shared cryptographic hardware device key (`X-Device-Id`, `X-Device-Key`) verified via constant-time HMAC check in API gateway middleware.
- **Data Privacy:** Passenger faces in evidence snapshots are processed on-premise at the edge or downscaled/blurred before cloud storage to comply with data privacy standards.
