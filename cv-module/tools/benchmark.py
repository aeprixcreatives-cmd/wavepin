"""
Hardware benchmark tool for PasaHero Edge CV Module.
Evaluates YOLOv8 inference FPS, tracking latency, and end-to-end pipeline throughput
on target edge hardware (Raspberry Pi, Jetson, Mini-PC).
"""

import argparse
import platform
import sys
import time
import numpy as np
import cv2

from src.detector import PersonDetector
from src.tracker import PersonTracker
from src.counter import DoorCounter
from src.utils.roi_config import ROILine, Point


def print_system_info():
    """Print edge hardware platform info."""
    print("=" * 60)
    print("        PasaHero Hardware & CV Benchmark")
    print("=" * 60)
    print(f"  OS / Platform:   {platform.system()} {platform.release()} ({platform.machine()})")
    print(f"  Python Version:  {platform.python_version()}")
    print(f"  OpenCV Version:  {cv2.__version__}")
    try:
        import torch
        print(f"  PyTorch Version: {torch.__version__}")
        print(f"  CUDA Available:  {torch.cuda.is_available()}")
        if torch.cuda.is_available():
            print(f"  CUDA Device:     {torch.cuda.get_device_name(0)}")
    except ImportError:
        print("  PyTorch:         Not installed / Using ONNX runtime")
    print("=" * 60)


def run_benchmark(model_path: str = "yolov8n.pt", num_frames: int = 100, width: int = 1280, height: int = 720):
    """Run staged micro-benchmarks on detection, tracking, and full pipeline."""
    print_system_info()

    # Create synthetic test frames with human-like mock rectangles
    dummy_frame = np.random.randint(0, 255, (height, width, 3), dtype=np.uint8)

    print(f"\n[*] 1. Loading Model ({model_path})...")
    load_start = time.time()
    try:
        detector = PersonDetector(model_path=model_path, confidence_threshold=0.45)
        print(f"[+] Model loaded in {time.time() - load_start:.2f} seconds.")
    except Exception as e:
        print(f"[-] Failed to load model: {e}")
        return

    # Warmup
    print("[*] Performing 5 warmup inference passes...")
    for _ in range(5):
        detector.detect(dummy_frame)

    # 1. Detector Raw Benchmark
    print(f"[*] 2. Benchmarking YOLOv8 Inference on {num_frames} frames ({width}x{height})...")
    t0 = time.time()
    for _ in range(num_frames):
        _ = detector.detect(dummy_frame)
    det_elapsed = time.time() - t0
    det_fps = num_frames / det_elapsed
    print(f"[+] Detection Throughput: {det_fps:.2f} FPS (Avg Latency: {(det_elapsed/num_frames)*1000:.1f} ms)")

    # 2. Tracker Benchmark
    print(f"\n[*] 3. Benchmarking Tracker on {num_frames} frames...")
    tracker = PersonTracker()
    # Mock detections
    from src.detector import Detection
    mock_detections = [
        Detection(bbox=(300.0, 200.0, 400.0, 450.0), confidence=0.85, class_id=0),
        Detection(bbox=(600.0, 220.0, 700.0, 480.0), confidence=0.78, class_id=0),
    ]

    t0 = time.time()
    for _ in range(num_frames):
        _ = tracker.update(mock_detections, dummy_frame)
    tracker_elapsed = time.time() - t0
    tracker_fps = num_frames / tracker_elapsed
    print(f"[+] Tracker Throughput:  {tracker_fps:.2f} FPS (Avg Latency: {(tracker_elapsed/num_frames)*1000:.2f} ms)")

    # 3. End-to-End Pipeline Benchmark (Detection + Tracking + Counter)
    print(f"\n[*] 4. Benchmarking Full Pipeline Simulation ({num_frames} frames)...")
    roi_line = ROILine(p1=Point(200, 360), p2=Point(1000, 360))
    counter = DoorCounter(roi_line=roi_line)

    t0 = time.time()
    for i in range(num_frames):
        dets = detector.detect(dummy_frame)
        tracks = tracker.update(dets, dummy_frame)
        _ = counter.process_tracks(tracks, dummy_frame)
    pipeline_elapsed = time.time() - t0
    pipeline_fps = num_frames / pipeline_elapsed
    print(f"[+] End-to-End Throughput: {pipeline_fps:.2f} FPS (Avg Latency: {(pipeline_elapsed/num_frames)*1000:.1f} ms)")

    print("\n" + "=" * 60)
    print("                 BENCHMARK SUMMARY")
    print("=" * 60)
    print(f"  Pure Detection FPS:    {det_fps:.1f}")
    print(f"  Tracker FPS:           {tracker_fps:.1f}")
    print(f"  Full Pipeline FPS:     {pipeline_fps:.1f}")
    if pipeline_fps >= 15.0:
        print("  STATUS: [PASS] Real-time edge performance verified (>= 15 FPS)")
    else:
        print("  STATUS: [WARNING] Below 15 FPS. Consider enabling frame_skip or using ONNX/NPU")
    print("=" * 60)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="PasaHero Edge CV Benchmark")
    parser.add_argument("--model", default="yolov8n.pt", help="Path or name of YOLOv8 model")
    parser.add_argument("--frames", type=int, default=100, help="Number of benchmark iterations")
    parser.add_argument("--width", type=int, default=1280, help="Test resolution width")
    parser.add_argument("--height", type=int, default=720, help="Test resolution height")
    args = parser.parse_args()

    run_benchmark(
        model_path=args.model,
        num_frames=args.frames,
        width=args.width,
        height=args.height,
    )
