# PasaHero REST & WebSocket API Reference

Base URL (Development): `http://localhost:4000/api/v1`  
WebSocket URL: `ws://localhost:4000/socket.io/`

---

## 1. Authentication & Common Headers

### Standard Request Headers
```http
Content-Type: application/json
Authorization: Bearer <jwt_access_token>
```

### Edge Device Headers (CV Hardware)
```http
Content-Type: application/json
X-Device-Id: cv-edge-001
X-Device-Key: <hardware_device_secret>
```

### Standard Error Response Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid trip identifier supplied",
    "details": []
  }
}
```

---

## 2. Authentication API (`/auth`)

### 2.1 Register User
- **Method:** `POST`
- **Path:** `/auth/register`
- **Access:** Admin only
- **Request Body:**
```json
{
  "email": "conductor.juan@pasahero.ph",
  "password": "SecurePassword123!",
  "fullName": "Juan Dela Cruz",
  "role": "CONDUCTOR",
  "phone": "+639171234567"
}
```
- **Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "usr_9a8b7c",
    "email": "conductor.juan@pasahero.ph",
    "fullName": "Juan Dela Cruz",
    "role": "CONDUCTOR",
    "createdAt": "2026-11-24T10:00:00Z"
  }
}
```

### 2.2 Login User
- **Method:** `POST`
- **Path:** `/auth/login`
- **Request Body:**
```json
{
  "email": "operator@pasahero.ph",
  "password": "SecurePassword123!"
}
```
- **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "eyJhbGciOi...",
    "user": {
      "id": "usr_01",
      "email": "operator@pasahero.ph",
      "role": "OPERATOR"
    }
  }
}
```

### 2.3 Refresh Token
- **Method:** `POST`
- **Path:** `/auth/refresh`
- **Request Body:**
```json
{
  "refreshToken": "eyJhbGciOi..."
}
```

### 2.4 Logout
- **Method:** `POST`
- **Path:** `/auth/logout`

### 2.5 Current Profile
- **Method:** `GET`
- **Path:** `/auth/me`

---

## 3. Vehicles API (`/vehicles`)

### 3.1 List Vehicles
- **Method:** `GET`
- **Path:** `/vehicles?status=ACTIVE&routeId=route-101`
- **Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "veh-001",
      "plateNumber": "ABC-1234",
      "capacity": 24,
      "model": "Modern PUV Class 2",
      "status": "IN_SERVICE",
      "activeTripId": "trip-8921",
      "currentLocation": {
        "latitude": 14.5547,
        "longitude": 121.0244,
        "speed": 28.5,
        "updatedAt": "2026-11-24T10:15:30Z"
      }
    }
  ]
}
```

### 3.2 Create Vehicle
- **Method:** `POST`
- **Path:** `/vehicles`

### 3.3 Get Vehicle by ID
- **Method:** `GET`
- **Path:** `/vehicles/:id`

### 3.4 Update Vehicle
- **Method:** `PATCH`
- **Path:** `/vehicles/:id`

### 3.5 Delete Vehicle
- **Method:** `DELETE`
- **Path:** `/vehicles/:id`

### 3.6 Get Live Vehicle Location
- **Method:** `GET`
- **Path:** `/vehicles/:id/location`

---

## 4. Trips API (`/trips`)

### 4.1 Start Trip
- **Method:** `POST`
- **Path:** `/trips/start`
- **Request Body:**
```json
{
  "vehicleId": "veh-001",
  "routeId": "route-05",
  "conductorId": "usr_02",
  "driverId": "usr_03",
  "startOdometer": 45120.5
}
```
- **Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "tripId": "trip-8921",
    "vehicleId": "veh-001",
    "routeId": "route-05",
    "status": "IN_PROGRESS",
    "startTime": "2026-11-24T10:00:00Z"
  }
}
```

### 4.2 End Trip
- **Method:** `POST`
- **Path:** `/trips/:id/end`
- **Request Body:**
```json
{
  "endOdometer": 45142.0,
  "notes": "Completed route without incident."
}
```

### 4.3 Get Trip by ID
- **Method:** `GET`
- **Path:** `/trips/:id`

### 4.4 List Active Trips
- **Method:** `GET`
- **Path:** `/trips/active`

### 4.5 Trip History
- **Method:** `GET`
- **Path:** `/trips/history?vehicleId=veh-001&startDate=2026-11-01&endDate=2026-11-24`

---

## 5. Passenger & Fare Events API (`/events`)

### 5.1 Manual Conductor Passenger Event
- **Method:** `POST`
- **Path:** `/events/manual`
- **Request Body:**
```json
{
  "tripId": "trip-8921",
  "eventType": "BOARD", // "BOARD" or "ALIGHT"
  "passengerCount": 2,
  "latitude": 14.5548,
  "longitude": 121.0245,
  "timestamp": "2026-11-24T10:14:22Z"
}
```

### 5.2 Edge CV Passenger Event
- **Method:** `POST`
- **Path:** `/events/cv`
- **Headers:** `X-Device-Id`, `X-Device-Key`
- **Request Body:**
```json
{
  "vehicleId": "veh-001",
  "eventType": "BOARD", // "BOARD" or "ALIGHT"
  "trackId": 142,
  "timestamp": "2026-11-24T10:14:21Z",
  "confidence": 0.912,
  "coordinates": {
    "x": 640.5,
    "y": 360.0
  }
}
```

### 5.3 Edge CV Batch Events
- **Method:** `POST`
- **Path:** `/events/cv/batch`

### 5.4 Record Fare Collection
- **Method:** `POST`
- **Path:** `/events/fare`
- **Request Body:**
```json
{
  "tripId": "trip-8921",
  "ticketType": "REGULAR", // "REGULAR", "STUDENT", "SENIOR", "PWD"
  "amount": 25.00,
  "paymentMethod": "CASH", // "CASH", "QR_GCASH", "CARD_BEEP"
  "passengerCount": 1,
  "latitude": 14.5548,
  "longitude": 121.0245,
  "timestamp": "2026-11-24T10:14:30Z"
}
```

### 5.5 Get Events by Trip
- **Method:** `GET`
- **Path:** `/events/trip/:tripId`

### 5.6 Get Trip Summary & Variance
- **Method:** `GET`
- **Path:** `/events/trip/:tripId/summary`
- **Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "tripId": "trip-8921",
    "manual": {
      "boarded": 42,
      "alighted": 38,
      "currentOnBoard": 4
    },
    "cv": {
      "boarded": 44,
      "alighted": 40,
      "currentOnBoard": 4
    },
    "discrepancyDelta": 2,
    "totalRevenueCollected": 1050.00,
    "estimatedRevenueCV": 1100.00,
    "leakageEstimate": 50.00
  }
}
```

---

## 6. GPS Tracking API (`/gps`)

### 6.1 Submit Current Location
- **Method:** `POST`
- **Path:** `/gps/location`
- **Request Body:**
```json
{
  "vehicleId": "veh-001",
  "tripId": "trip-8921",
  "latitude": 14.5547,
  "longitude": 121.0244,
  "speed": 28.5,
  "heading": 182.0,
  "altitude": 15.2,
  "accuracy": 3.4,
  "timestamp": "2026-11-24T10:15:30Z"
}
```

### 6.2 Get Historical Breadcrumb Trail
- **Method:** `GET`
- **Path:** `/gps/:vehicleId/history?startTime=2026-11-24T08:00:00Z&endTime=2026-11-24T12:00:00Z`

---

## 7. Analytics API (`/analytics`)

### 7.1 Revenue Analytics
- **Method:** `GET`
- **Path:** `/analytics/revenue?period=daily&date=2026-11-24`

### 7.2 Ridership Metrics
- **Method:** `GET`
- **Path:** `/analytics/ridership?routeId=route-05&interval=hour`

### 7.3 Discrepancy Breakdown
- **Method:** `GET`
- **Path:** `/analytics/discrepancies?threshold=3&status=UNRESOLVED`

### 7.4 Per-Vehicle Performance
- **Method:** `GET`
- **Path:** `/analytics/vehicles/:id?period=month`

---

## 8. WebSocket Event Specifications

Connected clients (Web Dashboard / Mobile App) establish a Socket.IO connection:
```javascript
const socket = io("http://localhost:4000", {
  auth: { token: "Bearer <token>" }
});
```

### Broadcasted Server Events:
1. `vehicle:location` — Emitted when a vehicle's GPS coordinate updates.
   ```json
   { "vehicleId": "veh-001", "lat": 14.5547, "lng": 121.0244, "speed": 28.5, "heading": 182 }
   ```
2. `passenger:update` — Real-time passenger board/alight counter changes.
   ```json
   { "vehicleId": "veh-001", "tripId": "trip-8921", "onBoard": 18, "capacity": 24 }
   ```
3. `trip:started` — Emitted when conductor begins route.
4. `trip:ended` — Emitted on shift completion.
5. `discrepancy:alert` — High-priority notification when manual vs CV variance exceeds threshold.
   ```json
   {
     "alertId": "alt-551",
     "vehicleId": "veh-001",
     "tripId": "trip-8921",
     "severity": "WARNING",
     "manualCount": 12,
     "cvCount": 16,
     "discrepancy": 4,
     "location": { "lat": 14.5548, "lng": 121.0245 },
     "timestamp": "2026-11-24T10:14:35Z"
   }
   ```
6. `fare:collected` — Emitted whenever conductor issues ticket.
