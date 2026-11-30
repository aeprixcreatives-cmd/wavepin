# PasaHero Deployment Guide

This guide covers deployment instructions for the PasaHero platform across cloud infrastructure (AWS / Kubernetes) and vehicular edge computing nodes (Raspberry Pi / NVIDIA Jetson).

---

## 1. Environment Configurations Matrix

### 1.1 Backend Environment Variables (`backend/.env`)
```ini
NODE_ENV=production
PORT=4000
DATABASE_URL="postgresql://pasahero_admin:SecretDBPassword@postgres.pasahero.internal:5432/pasahero?schema=public"
REDIS_URL="redis://:RedisAuthPass@redis.pasahero.internal:6379"
JWT_SECRET="your-ultra-secure-jwt-secret-key-minimum-32-chars"
JWT_REFRESH_SECRET="your-ultra-secure-refresh-secret-key"
CORS_ORIGIN="https://dashboard.pasahero.ph"
SOCKET_CORS_ORIGIN="https://dashboard.pasahero.ph"
AWS_S3_BUCKET_NAME="pasahero-snapshots-prod"
AWS_REGION="ap-southeast-1"
DISCREPANCY_THRESHOLD=3
```

### 1.2 Web Dashboard Variables (`web/.env.production`)
```ini
NEXT_PUBLIC_API_URL="https://api.pasahero.ph/api/v1"
NEXT_PUBLIC_WS_URL="wss://api.pasahero.ph"
NEXT_PUBLIC_MAPBOX_TOKEN="" # Optional: fallback to OpenStreetMap
```

### 1.3 Edge CV Module Variables (`cv-module/config.yaml`)
```yaml
device:
  device_id: "cv-edge-001"
  vehicle_id: "veh-001"
  device_key: "secure_device_token"
  health_port: 8080
camera:
  source: 0 # Or RTSP URL
api:
  url: "https://api.pasahero.ph/api/v1"
```

---

## 2. Cloud Infrastructure Deployment

### 2.1 Option A: Infrastructure as Code with Terraform (AWS)
Located in `infrastructure/terraform/`:
```bash
cd infrastructure/terraform

# Initialize Terraform plugins
terraform init

# Plan provisioning (ECS, RDS, Redis, S3, ALB)
terraform plan -out=tfplan.binary

# Apply infrastructure changes
terraform apply tfplan.binary
```

### 2.2 Option B: Kubernetes Deployment
Apply the manifests located in `infrastructure/k8s/`:
```bash
# 1. Create namespace
kubectl create namespace pasahero

# 2. Deploy Redis
kubectl apply -f infrastructure/k8s/redis-deployment.yaml -n pasahero

# 3. Deploy Backend API
kubectl apply -f infrastructure/k8s/backend-deployment.yaml -n pasahero

# 4. Deploy Next.js Web Dashboard
kubectl apply -f infrastructure/k8s/web-deployment.yaml -n pasahero

# 5. Verify status
kubectl get pods,svc -n pasahero
```

### 2.3 Database Setup & Migrations
PostgreSQL with TimescaleDB extension must be initialized:
```bash
# Connect to PostgreSQL and enable TimescaleDB
psql -U pasahero_admin -d pasahero -c "CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;"

# Run Prisma schema migrations from backend directory
cd backend
npx prisma migrate deploy

# Initialize TimescaleDB Hypertables (if not automated via migration)
psql -U pasahero_admin -d pasahero -c "
  SELECT create_hypertable('passenger_events', 'timestamp', if_not_exists => TRUE);
  SELECT create_hypertable('gps_logs', 'timestamp', if_not_exists => TRUE);
"
```

---

## 3. Edge CV Module Deployment (Vehicles)

### 3.1 Edge Hardware Checklist
- Target device: Raspberry Pi 4 (4GB/8GB) or NVIDIA Jetson Orin Nano
- MicroSD card (64GB SanDisk Extreme) or NVMe SSD
- USB 3.0 / MIPI CSI Wide-Angle Camera
- Wide-input automotive DC step-down regulator (9V-36V DC -> 5V 4A USB-C)

### 3.2 Operating System & Dependencies
```bash
# Flash Raspberry Pi OS 64-bit Lite (Debian Bookworm)
# Boot and clone project
git clone https://github.com/pasahero/pasahero.git /opt/pasahero
cd /opt/pasahero/cv-module

# Run hardware initialization script
sudo ./setup.sh

# Create Python virtual environment
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

### 3.3 Running as a Systemd Background Service
Create `/etc/systemd/system/pasahero-cv.service`:
```ini
[Unit]
Description=PasaHero Edge Computer Vision Passenger Counter
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=pi
WorkingDirectory=/opt/pasahero/cv-module
ExecStart=/opt/pasahero/cv-module/venv/bin/python -m src.main --config config.yaml --no-display
Restart=always
RestartSec=5
Environment=PYTHONUNBUFFERED=1

[Install]
WantedBy=multi-user.target
```

Enable and start the service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable pasahero-cv
sudo systemctl start pasahero-cv
sudo systemctl status pasahero-cv
```

### 3.4 Edge Docker Deployment (Alternative)
```bash
cd cv-module
docker build -t pasahero/cv-module:latest .
docker run -d \
  --name pasahero-cv \
  --restart always \
  --device=/dev/video0:/dev/video0 \
  -p 8080:8080 \
  -v $(pwd)/config.yaml:/app/config.yaml \
  pasahero/cv-module:latest
```
