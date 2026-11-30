"""
Camera connectivity and performance test utility for PasaHero CV Module.
Tests USB/RTSP camera sources, verifies resolution, and measures capture FPS.
"""

import argparse
import time
import cv2


def test_camera_connection(source, width: int = 1280, height: int = 720, num_frames: int = 60, save_snapshot: bool = False):
    """Test video source and print diagnostics."""
    # Convert source to int if integer string passed
    try:
        source_idx = int(source)
    except ValueError:
        source_idx = source

    print(f"[*] Testing camera connection to source: {source}...")

    if isinstance(source_idx, int):
        cap = cv2.VideoCapture(source_idx, cv2.CAP_V4L2)
    else:
        cap = cv2.VideoCapture(source_idx)

    if not cap.isOpened():
        print(f"[-] FAILED: Could not open camera source {source}")
        return False

    cap.set(cv2.CAP_PROP_FRAME_WIDTH, width)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, height)

    actual_w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    actual_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    backend = cap.getBackendName()

    print(f"[+] Camera opened successfully!")
    print(f"    Backend: {backend}")
    print(f"    Resolution: {actual_w}x{actual_h} (requested: {width}x{height})")
    print(f"    Target Frame Count for FPS test: {num_frames}")

    # Read frames and benchmark
    frames_read = 0
    start_time = time.time()
    last_frame = None

    for i in range(num_frames):
        ret, frame = cap.read()
        if not ret or frame is None:
            print(f"[-] Warning: Failed to read frame {i + 1}")
            continue
        frames_read += 1
        last_frame = frame

    elapsed = time.time() - start_time
    fps = frames_read / elapsed if elapsed > 0 else 0.0

    print(f"[+] Capture Benchmark Results:")
    print(f"    Frames Read: {frames_read}/{num_frames}")
    print(f"    Total Time: {elapsed:.2f} seconds")
    print(f"    Average Capture FPS: {fps:.2f} fps")

    if save_snapshot and last_frame is not None:
        cv2.imwrite("test_camera_sample.jpg", last_frame)
        print(f"[+] Sample snapshot saved to 'test_camera_sample.jpg'")

    cap.release()
    return True


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Test camera stream connectivity and FPS")
    parser.add_argument("--source", default="0", help="Camera index (e.g. 0) or RTSP URL")
    parser.add_argument("--width", type=int, default=1280, help="Frame width")
    parser.add_argument("--height", type=int, default=720, help="Frame height")
    parser.add_argument("--frames", type=int, default=60, help="Frames to measure")
    parser.add_argument("--save", action="store_true", help="Save a sample frame to disk")
    args = parser.parse_args()

    test_camera_connection(
        source=args.source,
        width=args.width,
        height=args.height,
        num_frames=args.frames,
        save_snapshot=args.save,
    )
