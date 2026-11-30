# PasaHero Troubleshooting Guide

Common issues, root causes, and verified resolutions across all PasaHero system components.

---

## 1. Computer Vision & Edge Hardware

### 1.1 Camera Device Not Found (`/dev/video0: No such file or directory`)
- **Root Cause:** Camera ribbon or USB cable unplugged, or user lacks video permissions.
- **Resolution:**
  1. Check connected video devices:
     ```bash
     ls -la /dev/video*
     v4l2-ctl --list-devices
     ```
  2. If using Raspberry Pi Camera Module, enable legacy/unicam camera support in `raspi-config`:
     ```bash
     sudo raspi-config nonint do_camera 0
     ```
  3. Ensure user belongs to the `video` group:
     ```bash
     sudo usermod -aG video $USER
     ```

### 1.2 Pipeline Running at Low FPS (< 10 FPS)
- **Root Cause:** Running full float32 YOLOv8 inference on CPU without quantization or frame skipping.
- **Resolution:**
  1. Set `frame_skip: 2` or `frame_skip: 3` in `config.yaml`.
  2. Export model to ONNX runtime:
     ```bash
     python3 -c "from ultralytics import YOLO; YOLO('yolov8n.pt').export(format='onnx')"
     ```
  3. Check CPU temperature to verify the edge board isn't thermally throttling:
     ```bash
     vcgencmd measure_temp # On Raspberry Pi
     ```

### 1.3 Inaccurate Passenger Counting (Overcounting / Undercounting)
- **Root Cause:** Incorrect ROI line placement or occlusion from passengers lingering in door threshold.
- **Resolution:**
  1. Run `python tools/calibrate_roi.py` and ensure the counting line bisects the portal where passengers take their decisive step.
  2. Adjust `hysteresis_distance_px` in `config.yaml` from 25 to 35 to prevent hovering passengers from triggering multiple crossings.
  3. Clean the camera lens of dust/grease.

---

## 2. Mobile Conductor Application

### 2.1 GPS Locations Not Updating
- **Root Cause:** Android OS battery optimization sleeping the background service or Location permission not set to "Allow all the time".
- **Resolution:**
  1. In Android Settings -> Apps -> PasaHero -> Battery -> Set to **Unrestricted**.
  2. Permissions -> Location -> Select **Allow all the time** and enable **Use precise location**.

### 2.2 Offline Sync Queue Stuck
- **Root Cause:** Corrupted local SQLite database or expired JWT auth token.
- **Resolution:**
  1. In app settings, tap **Sync Diagnostics**.
  2. Tap **Force Re-authenticate** to refresh the token.
  3. If persistent, tap **Export Backup Log** before clearing application cache.

---

## 3. Backend & Database

### 3.1 TimescaleDB Query Timeouts on `gps_logs` or `passenger_events`
- **Root Cause:** Missing chunk compression or missing composite index on `(vehicleId, timestamp)`.
- **Resolution:**
  1. Ensure hypertable compression policy is active:
     ```sql
     ALTER TABLE gps_logs SET (
       timescaledb.compress,
       timescaledb.compress_segmentby = 'vehicleId'
     );
     SELECT add_compression_policy('gps_logs', INTERVAL '7 days');
     ```
  2. Verify index exists:
     ```sql
     CREATE INDEX IF NOT EXISTS idx_gps_vehicle_time ON gps_logs ("vehicleId", "timestamp" DESC);
     ```

### 3.2 Redis BullMQ Workers Stalled
- **Root Cause:** Redis memory limit reached (`OOM command not allowed`) or job unhandled exceptions.
- **Resolution:**
  1. Check Redis memory usage:
     ```bash
     redis-cli info memory
     ```
  2. Clear stale failed jobs:
     ```bash
     redis-cli del "bull:discrepancyQueue:failed"
     ```

---

## 4. WebSocket & Real-Time Sync

### 4.1 Web Dashboard Not Receiving Live Vehicle Coordinates
- **Root Cause:** Socket.IO CORS origin mismatch or client not joining vehicle room.
- **Resolution:**
  1. Verify `CORS_ORIGIN` in backend `.env` matches the exact frontend origin (including protocol and port).
  2. Check browser developer console for WebSocket handshake errors (HTTP 401 or 400).
  3. Verify reverse proxy allows WebSocket upgrades (see `infrastructure/nginx/nginx.conf`).
