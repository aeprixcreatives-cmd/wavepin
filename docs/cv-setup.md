# PasaHero Computer Vision Setup Guide

This guide details the hardware mounting, camera optics, YOLOv8 model optimization, and ROI calibration required to achieve >95% passenger counting accuracy on public transit vehicles.

---

## 1. Hardware Architecture & Recommendations

```
┌────────────────────────────────────────────────────────┐
│               Bus / Jeepney Ceiling                   │
│                                                        │
│                  ┌──────────────┐                      │
│                  │  Wide-Angle  │ (Overhead Lens)      │
│                  │  Lens Camera │                      │
│                  └──────┬───────┘                      │
│                         │                              │
│       Field of View     │ 120°-140°                    │
│      (Downwards)       ▼                               │
│                   ───────────── (Door Threshold)       │
│                  ░░░░░░░░░░░░░░                        │
│                     Vestibule                          │
│                                                        │
│               [Street] ◄─────► [Bus Interior]          │
└────────────────────────────────────────────────────────┘
```

### 1.1 Camera Specs
- **Sensor:** 1/2.8" or 1/2.7" Sony STARVIS CMOS (superior low-light capability).
- **Field of View (FOV):** 120° to 150° diagonal lens to cover the full width of the entrance portal.
- **Resolution & Frame Rate:** 1080p @ 30 FPS.
- **Interface:** USB 3.0 / UVC compliant or RTSP PoE IP camera.
- **Illumination:** Integrated 850nm IR LEDs or cabin ambient lighting to ensure visibility during evening shifts.

### 1.2 Mounting Guidelines
1. **Position:** Mount directly overhead above the door aperture, tilted slightly (10°-15°) toward the entrance threshold.
2. **Height:** 2.0 to 2.4 meters from the vehicle floor.
3. **Vibration Damping:** Use rubber isolation grommets between the camera mounting bracket and the vehicle chassis.

---

## 2. Software Installation & Model Optimization

### 2.1 Dependencies Installation
Run the automated hardware setup script:
```bash
cd cv-module
chmod +x setup.sh
sudo ./setup.sh
```

Install Python packages:
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 2.2 Model Selection & Export
By default, the pipeline uses `yolov8n.pt` (Nano). On resource-constrained edge hardware like Raspberry Pi, export the model to ONNX for 2x inference speedup:
```bash
python3 -c "from ultralytics import YOLO; model = YOLO('yolov8n.pt'); model.export(format='onnx', imgsz=640, half=False)"
```
Update `cv-module/config.yaml`:
```yaml
detector:
  model_path: "yolov8n.onnx"
  frame_skip: 2  # Skips every other frame for detector to balance CPU load
```

On NVIDIA Jetson nodes, export to TensorRT engine:
```bash
python3 -c "from ultralytics import YOLO; model = YOLO('yolov8n.pt'); model.export(format='engine', half=True, device=0)"
```

---

## 3. Step-by-Step Calibration Workflow

### Step 1: Verify Camera Connectivity
Run the camera test script to inspect the active video feed and FPS:
```bash
python tools/test_camera.py --source 0 --width 1280 --height 720 --frames 60 --save
```
Ensure `test_camera_sample.jpg` is clear, properly oriented, and covers the passenger entrance.

### Step 2: Calibrate the ROI Counting Line
The ROI line determines the boundary where a passenger's track centroid triggers an `IN` or `OUT` event.
Run the interactive calibration tool:
```bash
python tools/calibrate_roi.py --config config.yaml
```

1. A window titled `PasaHero - ROI Calibration Tool` will appear.
2. **Left-click on the left door jamb** to place Point 1 (Blue).
3. **Left-click on the right door jamb** to place Point 2 (Red).
4. Verify the line bisects the portal where passengers step in/out.
5. Press **'s'** to write coordinates directly into `config.yaml`.
6. Press **'q'** to exit.

### Step 3: Run the Hardware Benchmark
Validate real-time throughput on the vehicle edge box:
```bash
python tools/benchmark.py --model yolov8n.pt --frames 100
```
- Minimum Target: **15.0 FPS**.
- If FPS is under 15, adjust `frame_skip` to 2 or 3 in `config.yaml`.

---

## 4. Diagnostics & Remote Health

The CV module exposes an HTTP health daemon on port `8080`:
```bash
curl http://localhost:8080/health
```
Example Output:
```json
{
  "healthy": true,
  "status": "running",
  "deviceId": "cv-edge-001",
  "uptimeSeconds": 1420.5,
  "currentFps": 28.4,
  "cameraConnected": true,
  "detectorLoaded": true,
  "passengers": {
    "boarded": 64,
    "alighted": 58,
    "onboard": 6
  }
}
```
