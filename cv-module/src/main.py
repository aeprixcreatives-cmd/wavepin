"""
PasaHero Computer Vision Module - Main Entry Point.
Coordinates video capture, YOLOv8 object detection, ByteTrack tracking,
ROI crossing event calculation, and cloud telemetry synchronization.
"""

import argparse
import os
import queue
import signal
import sys
import threading
import time
from typing import Any, Dict, Tuple
import cv2
import yaml

from .camera import CameraCapture
from .detector import PersonDetector
from .tracker import PersonTracker
from .counter import DoorCounter, PassengerEvent
from .api_client import APIClient
from .snapshot import SnapshotCapture
from .health import HealthState, start_health_server
from .utils.roi_config import load_roi_from_config
from .utils.visualization import FrameVisualizer
from .utils.logger import setup_logging, get_logger


def load_yaml_config(config_path: str) -> Dict[str, Any]:
    """Load configuration YAML file."""
    if not os.path.exists(config_path):
        raise FileNotFoundError(f"Configuration file not found: {config_path}")

    with open(config_path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f) or {}


class PasaHeroCVPipeline:
    """Full CV pipeline orchestrator."""

    def __init__(self, config: Dict[str, Any], show_display: bool = True):
        self.config = config
        self.show_display = show_display
        self.running = False

        # Setup logging
        log_cfg = config.get("logging", {})
        self.logger = setup_logging(
            level=log_cfg.get("level", "INFO"),
            format_type=log_cfg.get("format", "json"),
        )

        device_cfg = config.get("device", {})
        self.device_id = device_cfg.get("device_id", "cv-edge-001")
        self.vehicle_id = device_cfg.get("vehicle_id", "veh-001")
        self.device_key = device_cfg.get("device_key", "")
        health_port = device_cfg.get("health_port", 8080)

        # Health monitor state
        self.health_state = HealthState(
            device_id=self.device_id,
            vehicle_id=self.vehicle_id,
            status="starting",
        )
        start_health_server(host="0.0.0.0", port=health_port, state=self.health_state)

        # API Client
        api_cfg = config.get("api", {})
        self.api_client = APIClient(
            base_url=api_cfg.get("url", "http://localhost:4000/api/v1"),
            device_id=self.device_id,
            vehicle_id=self.vehicle_id,
            device_key=self.device_key,
            events_endpoint=api_cfg.get("events_endpoint", "/cv/detect"),
            heartbeat_endpoint=api_cfg.get("heartbeat_endpoint", "/cv/heartbeat"),
            snapshot_endpoint=api_cfg.get("upload_snapshot_endpoint", "/events/snapshot"),
            timeout_seconds=api_cfg.get("timeout_seconds", 5.0),
            max_retries=api_cfg.get("max_retries", 3),
            retry_delay_seconds=api_cfg.get("retry_delay_seconds", 2.0),
        )

        # Snapshots
        snap_cfg = config.get("snapshots", {})
        self.snapshot_capture = SnapshotCapture(
            enabled=snap_cfg.get("enabled", True),
            quality=snap_cfg.get("quality", 80),
            max_width=snap_cfg.get("max_width", 640),
            save_local_copy=snap_cfg.get("save_local_copy", False),
            local_storage_dir=snap_cfg.get("local_storage_dir", "./snapshots"),
        )

        # Camera
        cam_cfg = config.get("camera", {})
        self.camera = CameraCapture(
            source=cam_cfg.get("source", 0),
            width=cam_cfg.get("width", 1280),
            height=cam_cfg.get("height", 720),
            fps=cam_cfg.get("fps", 30),
            reconnect_delay=cam_cfg.get("reconnect_delay_seconds", 5.0),
            max_reconnect_attempts=cam_cfg.get("max_reconnect_attempts", 10),
            loop_video=bool(cam_cfg.get("loop_video", False)),
        )

        # Detector
        det_cfg = config.get("detector", {})
        self.frame_skip = max(1, det_cfg.get("frame_skip", 1))
        self.detector = PersonDetector(
            model_path=det_cfg.get("model_path", "yolov8n.pt"),
            confidence_threshold=det_cfg.get("confidence_threshold", 0.45),
            iou_threshold=det_cfg.get("iou_threshold", 0.50),
            target_classes=det_cfg.get("target_classes", [0]),
        )
        self.health_state.detector_loaded = True

        # Tracker
        tr_cfg = config.get("tracker", {})
        self.tracker = PersonTracker(
            track_thresh=tr_cfg.get("track_thresh", 0.45),
            track_buffer=tr_cfg.get("track_buffer", 30),
            match_thresh=tr_cfg.get("match_thresh", 0.80),
            frame_rate=tr_cfg.get("frame_rate", 30),
        )

        # Counter & ROI Line
        self._roi_normalized = bool(config.get("counter", {}).get("use_normalized_coordinates", False))
        self._roi_denormalized = False
        self.roi_line = load_roi_from_config(config)
        self.counter = DoorCounter(
            roi_line=self.roi_line,
            on_event_callback=self._handle_passenger_event,
        )

        # Visualizer
        self.visualizer = FrameVisualizer()

        # Async telemetry worker so HTTP retries never stall video frames
        self._telemetry_queue: "queue.Queue[Any]" = queue.Queue(maxsize=200)
        self._telemetry_thread = threading.Thread(
            target=self._telemetry_worker,
            daemon=True,
            name="CVTelemetryWorker",
        )
        self._telemetry_thread.start()

        # Telemetry timer
        self.last_heartbeat_time = 0.0
        self.heartbeat_interval = 15.0

    def _enqueue_telemetry(self, kind: str, payload: Any) -> None:
        try:
            self._telemetry_queue.put_nowait((kind, payload))
        except queue.Full:
            self.logger.warning("telemetry_queue_full_dropping_item", kind=kind)

    def _telemetry_worker(self) -> None:
        while True:
            item = self._telemetry_queue.get()
            if item is None:
                self._telemetry_queue.task_done()
                break
            kind, payload = item
            try:
                if kind == "event":
                    success = self.api_client.send_event(payload)
                    self.logger.info(
                        "event_dispatched_to_backend",
                        direction=payload.get("direction"),
                        status="sent" if success else "failed",
                    )
                elif kind == "heartbeat":
                    self.api_client.send_heartbeat(payload)
                elif kind == "snapshot":
                    snap_id, snap_bytes = payload
                    self.api_client.upload_snapshot(snap_id, snap_bytes)
            except Exception as err:
                self.logger.warning("telemetry_worker_error", kind=kind, error=str(err))
            finally:
                self._telemetry_queue.task_done()

    def _handle_passenger_event(self, event: PassengerEvent) -> None:
        """Callback invoked when crossing event occurs."""
        self.health_state.last_event_time = time.time()
        self.health_state.boarded_count = self.counter.boarded_count
        self.health_state.alighted_count = self.counter.alighted_count

        payload = event.to_dict(vehicle_id=self.vehicle_id, device_id=self.device_id)
        self._enqueue_telemetry("event", payload)

    def run(self) -> None:
        """Start the video analysis processing loop."""
        self.running = True
        self.health_state.status = "running"
        self.logger.info("starting_cv_pipeline_loop")

        self.camera.start_threaded_capture()

        frame_counter = 0
        fps_timer = time.time()
        fps_frames = 0
        current_fps = 0.0

        detections = []
        tracked_objects = []

        try:
            while self.running:
                ret, frame = self.camera.read_latest_frame()
                self.health_state.camera_connected = self.camera.is_connected

                if not ret or frame is None:
                    if self.camera._is_file_source and not self.camera._is_running:
                        self.logger.info("video_stream_finished_exiting")
                        break
                    time.sleep(0.01)
                    continue

                if self._roi_normalized and not self._roi_denormalized:
                    fh, fw = frame.shape[:2]
                    self.roi_line = load_roi_from_config(self.config, frame_width=fw, frame_height=fh)
                    self.counter.roi_line = self.roi_line
                    self._roi_denormalized = True

                frame_counter += 1
                fps_frames += 1

                # Calculate smoothed FPS
                now = time.time()
                elapsed = now - fps_timer
                if elapsed >= 1.0:
                    current_fps = fps_frames / elapsed
                    self.health_state.fps = current_fps
                    fps_frames = 0
                    fps_timer = now

                # Run detector + tracker on inferred frames to avoid stale-box replays
                if frame_counter % self.frame_skip == 0:
                    detections = self.detector.detect(frame)
                    tracked_objects = self.tracker.update(detections, frame)
                    events = self.counter.process_tracks(tracked_objects, frame)

                    for ev in events:
                        if self.snapshot_capture.enabled:
                            snap_bytes = self.snapshot_capture.capture_and_compress(
                                frame,
                                event_name=f"{ev.event_type.value}_{ev.track_id}",
                            )
                            if snap_bytes:
                                self._enqueue_telemetry("snapshot", (f"{ev.track_id}_{int(time.time())}", snap_bytes))

                # Periodic heartbeat telemetry
                if now - self.last_heartbeat_time >= self.heartbeat_interval:
                    self._enqueue_telemetry("heartbeat", self.health_state.to_dict())
                    self.last_heartbeat_time = now

                # Optional debug display
                if self.show_display:
                    annotated_frame = frame.copy()
                    annotated_frame = self.visualizer.draw_roi_line(annotated_frame, self.roi_line)
                    annotated_frame = self.visualizer.draw_tracked_persons(annotated_frame, tracked_objects)
                    annotated_frame = self.visualizer.draw_hud(
                        annotated_frame,
                        fps=current_fps,
                        boarded_count=self.counter.boarded_count,
                        alighted_count=self.counter.alighted_count,
                        device_id=self.device_id,
                    )

                    cv2.imshow("Wavepin Edge CV Debug View", annotated_frame)
                    key = cv2.waitKey(1) & 0xFF
                    if key in (27, ord("q")):  # ESC or q
                        self.logger.info("quit_key_pressed")
                        break

        except KeyboardInterrupt:
            self.logger.info("keyboard_interrupt_received")
        finally:
            self.stop()

    def stop(self) -> None:
        """Gracefully release camera, telemetry worker, and API client resources."""
        self.logger.info("stopping_cv_pipeline")
        self.running = False
        self.health_state.status = "stopped"
        self.camera.release()
        try:
            self._telemetry_queue.put_nowait(None)
        except queue.Full:
            pass
        if self._telemetry_thread and self._telemetry_thread.is_alive():
            self._telemetry_thread.join(timeout=2.0)
        self.api_client.close()
        if self.show_display:
            try:
                cv2.destroyAllWindows()
            except Exception:
                pass
        self.logger.info("cv_pipeline_stopped_cleanly")


def main():
    """Main CLI entry point."""
    parser = argparse.ArgumentParser(description="Wavepin Computer Vision Passenger Counting Module")
    parser.add_argument(
        "--config",
        type=str,
        default="config.yaml",
        help="Path to YAML configuration file (default: config.yaml)",
    )
    parser.add_argument(
        "--video",
        type=str,
        default=None,
        help="Optional local video file or RTSP URL overriding camera.source",
    )
    parser.add_argument(
        "--loop",
        action="store_true",
        help="Loop playback continuously when using --video with a local file",
    )
    parser.add_argument(
        "--no-display",
        action="store_true",
        help="Run in headless mode without X11/GUI debug window",
    )
    args = parser.parse_args()

    # Determine whether display is available (Windows desktop or X11 DISPLAY)
    has_display = (os.name == "nt" or bool(os.environ.get("DISPLAY"))) and not args.no_display

    try:
        config = load_yaml_config(args.config)
    except Exception as e:
        print(f"[-] Error loading configuration: {e}", file=sys.stderr)
        sys.exit(1)

    if args.video:
        config.setdefault("camera", {})["source"] = args.video
    if args.loop:
        config.setdefault("camera", {})["loop_video"] = True

    pipeline = PasaHeroCVPipeline(config=config, show_display=has_display)

    def sig_handler(signum, frame):
        pipeline.stop()
        sys.exit(0)

    signal.signal(signal.SIGINT, sig_handler)
    signal.signal(signal.SIGTERM, sig_handler)

    pipeline.run()


if __name__ == "__main__":
    main()
