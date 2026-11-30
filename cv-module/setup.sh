#!/usr/bin/env bash
# ==============================================================================
# PasaHero Edge CV Module - Raspberry Pi & Jetson Hardware Setup Script
# ==============================================================================
set -euo pipefail

echo "=========================================="
echo "   PasaHero Edge CV Module Setup"
echo "=========================================="

# Check if running as root
if [ "$EUID" -ne 0 ]; then
  echo "[-] Please run this script with sudo or as root: sudo ./setup.sh"
  exit 1
fi

echo "[*] Updating package repositories..."
apt-get update -y

echo "[*] Installing required system libraries and video tools..."
apt-get install -y --no-install-recommends \
  python3-dev \
  python3-pip \
  python3-venv \
  v4l-utils \
  libv4l-dev \
  ffmpeg \
  libglib2.0-0 \
  libsm6 \
  libxext6 \
  libxrender-dev \
  libgomp1 \
  curl \
  git

# Raspberry Pi Camera Configuration
if command -v raspi-config >/dev/null 2>&1; then
  echo "[*] Configuring Raspberry Pi Camera interface..."
  # Enable camera interface
  raspi-config nonint do_camera 0 || true
  # Enable I2C interface if needed
  raspi-config nonint do_i2c 0 || true
  echo "[+] Raspberry Pi camera interface enabled."
fi

# Ensure video group permissions
TARGET_USER="${SUDO_USER:-$USER}"
if [ -n "$TARGET_USER" ] && [ "$TARGET_USER" != "root" ]; then
  echo "[*] Adding user $TARGET_USER to video group..."
  usermod -aG video "$TARGET_USER"
fi

# Set up udev rules for USB cameras
echo "[*] Creating udev rules for USB cameras..."
cat << 'EOF' > /etc/udev/rules.d/99-pasahero-camera.rules
KERNEL=="video*", SUBSYSTEM=="video4linux", GROUP="video", MODE="0660"
EOF
udevadm control --reload-rules || true
udevadm trigger || true

echo "[*] Verifying available video devices..."
v4l2-ctl --list-devices || echo "[!] No v4l2 video devices currently detected."

echo "=========================================="
echo "[+] Hardware setup completed successfully."
echo "[+] Please reboot if camera interface was enabled for the first time."
echo "=========================================="
