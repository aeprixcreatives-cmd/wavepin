# PasaHero Operator Dashboard User Guide

Welcome to the **PasaHero Operator Web Dashboard**. This portal allows transport operators, depot managers, and compliance auditors to monitor active fleets, verify passenger counts, and protect daily fare revenue.

---

## 1. Navigating the Dashboard

The dashboard is structured into 5 core navigation panels:

```
┌────────────────────────────────────────────────────────┐
│  PasaHero Operator Portal                              │
├────────┬───────────────────────────────────────────────┤
│ [🗺️]  │ 1. Live Fleet Map (GPS, Passenger Load, Speed)│
│ [👥]  │ 2. Dual-Validation & Discrepancy Audits       │
│ [📊]  │ 3. Ridership & Route Utilization Analytics    │
│ [💰]  │ 4. Fare Revenue & Leakage Reconciliation       │
│ [⚙️]  │ 5. Fleet Vehicles & Hardware Health Telemetry  │
└────────┴───────────────────────────────────────────────┘
```

---

## 2. Live Fleet Map (`/fleet`)

The Fleet Map provides real-time situational awareness across all operating routes:
- **Vehicle Markers:** Colored based on operational status:
  - 🟢 **Normal:** In transit, occupancy within capacity (< 85%).
  - 🟡 **Crowded:** Vehicle nearing maximum licensed capacity (> 85%).
  - 🔴 **Discrepancy Alert:** Variance between CV count and conductor manual count exceeds threshold.
  - ⚫ **Inactive / Idle:** Parked at depot or offline.
- **Marker Click Info Card:**
  - Plate Number, Driver & Conductor on duty.
  - Current Speed, Route Progress (KM completed).
  - Real-time Passenger Count (e.g., `18 / 24 seats occupied`).

---

## 3. Discrepancy Alerts & Dual-Validation (`/discrepancies`)

The heart of PasaHero's revenue protection is the **Dual-Validation Engine**.

### 3.1 Understanding Discrepancies
When a vehicle stops at a transit station:
1. **Edge CV** logs $N_{CV}$ boardings.
2. **Conductor App** logs $N_{Manual}$ boardings and tickets.
3. If $|N_{CV} - N_{Manual}| \ge 3$, an automated alert is triggered.

### 3.2 Reviewing an Alert
1. Click on the notification bell or navigate to **Discrepancy Alerts**.
2. Click **Review Alert** on any incident.
3. You will see:
   - **Timestamp & GPS location** on the interactive map.
   - **Variance Breakdown:** e.g., CV detected 8 boardings, Conductor logged only 4 boardings.
   - **Evidence Snapshot:** Compressed image capture from the door overhead camera with the passenger bounding box highlighted.
4. **Action Resolution:**
   - **Acknowledge:** Mark as investigated (e.g., conductor collected fare shortly after).
   - **Flag for Shift Audit:** Escalate to depot cashier for shift-end discrepancy deduction.
   - **False Positive:** Mark if camera detected cargo/bulky luggage as a person.

---

## 4. Revenue & Ridership Analytics (`/analytics`)

### 4.1 Fare Revenue vs Estimated Potential
- **Collected Revenue:** Sum of all recorded cash and digital fare tickets issued by the conductor.
- **Estimated Revenue:** Theoretical fare based on total CV boarded passenger-kilometers calculated across route fare matrix.
- **Estimated Leakage Rate:** Percentage gap between estimated and collected revenue:
$$\text{Leakage \%} = \frac{\text{Estimated} - \text{Collected}}{\text{Estimated}} \times 100$$

### 4.2 Route Load Factor
- Heatmap showing peak boarding times (e.g., 07:00-09:00 AM, 05:00-07:30 PM).
- Identifies under-served stops and opportunities to inject additional vehicles.

---

## 5. Device Health & Edge Hardware Monitoring (`/devices`)

Inspect the operational integrity of vehicle-mounted CV cameras:
- **Camera Stream Status:** Connected / Disconnected.
- **Pipeline Frame Rate:** Verified operating at 20-30 FPS.
- **Heartbeat Age:** Warns if an edge device has not sent telemetry in > 60 seconds.
