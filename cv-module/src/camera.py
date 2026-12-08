"""
Camera Capture module for PasaHero CV Module.
Provides resilient video stream reading from USB webcams, RTSP IP cameras, and video files.
"""

import os
import time
import threading
from typing import Optional, Tuple, Union
import cv2
import numpy as np

from .utils.logger import get_logger

logger = get_logger("pasahero_cv.camera")


class CameraCapture:
    """Manages OpenCV VideoCapture with auto-reconnection and thread-safe frame access."""

    def __init__(
        self,
        source: Union[int, str] = 0,
        width: int = 1280,
        height: int = 720,
        fps: int = 30,
        reconnect_delay: float = 5.0,
        max_reconnect_attempts: int = 10,
        loop_video: bool = False,
    ):
        """Initialize camera capture instance.

        Args:
            source: Device index (e.g. 0) or RTSP URL / video file path string.
            width: Target capture width in pixels.
            height: Target capture height in pixels.
            fps: Desired frame rate.
            reconnect_delay: Seconds to wait before attempting reconnection.
            max_reconnect_attempts: Max successive reconnection retries.
            loop_video: Rewind and loop automatically when reading a local video file.
        """
        self.source = source
        self.width = width
        self.height = height
        self.desired_fps = fps
        self.reconnect_delay = reconnect_delay
        self.max_reconnect_attempts = max_reconnect_attempts
        self.loop_video = loop_video
        self._is_file_source = isinstance(source, str) and not source.lower().startswith(("rtsp://", "http://", "https://"))

        self.cap: Optional[cv2.VideoCapture] = None
        self._is_running: bool = False
        self._current_frame: Optional[np.ndarray] = None
        self._frame_lock = threading.Lock()
        self._capture_thread: Optional[threading.Thread] = None
        self._reconnect_count: int = 0
        self.last_frame_time: float = 0.0

    @property
    def is_connected(self) -> bool:
        """Check if video capture is actively open and receiving frames."""
        return self.cap is not None and self.cap.isOpened() and (time.time() - self.last_frame_time < 3.0)

    def open(self) -> bool:
        """Open the video stream source."""
        logger.info("opening_camera_source", source=self.source, width=self.width, height=self.height)
        try:
            if isinstance(self.source, int):
                backend = cv2.CAP_DSHOW if os.name == "nt" else cv2.CAP_V4L2
                self.cap = cv2.VideoCapture(self.source, backend)
                if not self.cap.isOpened():
                    self.cap.release()
                    self.cap = cv2.VideoCapture(self.source)
                if self.cap.isOpened():
                    self.cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*"MJPG"))
            else:
                # RTSP or file path
                self.cap = cv2.VideoCapture(self.source)

            if not self.cap.isOpened():
                logger.error("failed_to_open_camera_source", source=self.source)
                return False

            if not self._is_file_source:
                self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, self.width)
                self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, self.height)
                self.cap.set(cv2.CAP_PROP_FPS, self.desired_fps)

            actual_w = int(self.cap.get(cv2.CAP_PROP_FRAME_WIDTH))
            actual_h = int(self.cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            actual_fps = self.cap.get(cv2.CAP_PROP_FPS)

            logger.info("camera_opened_successfully", resolution=f"{actual_w}x{actual_h}", fps=actual_fps)
            self._reconnect_count = 0
            self.last_frame_time = time.time()
            return True

        except Exception as e:
            logger.exception("exception_opening_camera", error=str(e))
            return False

    def start_threaded_capture(self) -> None:
        """Start background daemon thread to continuously read frames and discard lag buffers."""
        if self._is_running:
            return

        if not self.is_connected:
            self.open()

        self._is_running = True
        self._capture_thread = threading.Thread(target=self._capture_loop, daemon=True, name="CameraCaptureWorker")
        self._capture_thread.start()
        logger.info("threaded_camera_capture_started")

    def _capture_loop(self) -> None:
        """Internal capture loop running in background thread."""
        while self._is_running:
            if self.cap is None or not self.cap.isOpened():
                self._handle_reconnect()
                continue

            ret, frame = self.cap.read()
            if not ret or frame is None:
                if self._is_file_source:
                    if self.loop_video:
                        self.cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                        time.sleep(0.01)
                        continue
                    logger.info("video_file_eof_reached")
                    self._is_running = False
                    break
                logger.warning("camera_read_failed_attempting_reconnect")
                self._handle_reconnect()
                continue

            with self._frame_lock:
                self._current_frame = frame
                self.last_frame_time = time.time()

            # Slight yield to avoid CPU burning if camera produces frames slowly
            time.sleep(0.001)

    def _handle_reconnect(self) -> None:
        """Handle stream reconnection with exponential backoff / delay."""
        if not self._is_running:
            return

        self._reconnect_count += 1
        logger.warning(
            "camera_disconnected_reconnecting",
            attempt=self._reconnect_count,
            max_attempts=self.max_reconnect_attempts,
        )

        if self.cap:
            try:
                self.cap.release()
            except Exception:
                pass
            self.cap = None

        time.sleep(self.reconnect_delay)
        if self._reconnect_count <= self.max_reconnect_attempts or self.max_reconnect_attempts == 0:
            self.open()
        else:
            logger.error("max_camera_reconnect_attempts_exceeded")
            time.sleep(self.reconnect_delay * 2)
            # Reset counter to keep trying eventually in edge operations
            self._reconnect_count = 0

    def read_latest_frame(self) -> Tuple[bool, Optional[np.ndarray]]:
        """Retrieve the latest captured video frame.

        Returns:
            Tuple of (success_flag, frame_numpy_array)
        """
        with self._frame_lock:
            if self._current_frame is not None:
                return True, self._current_frame.copy()
            return False, None

    def read(self) -> Tuple[bool, Optional[np.ndarray]]:
        """Synchronous frame read if threaded capture is not used."""
        if self._is_running:
            return self.read_latest_frame()

        if self.cap is None or not self.cap.isOpened():
            if not self.open():
                return False, None

        ret, frame = self.cap.read()
        if ret and frame is not None:
            self.last_frame_time = time.time()
            return True, frame
        return False, None

    def release(self) -> None:
        """Stop background capture and release video hardware resource."""
        logger.info("releasing_camera_capture")
        self._is_running = False
        if self._capture_thread and self._capture_thread.is_alive():
            self._capture_thread.join(timeout=2.0)

        if self.cap:
            self.cap.release()
            self.cap = None
        logger.info("camera_released")

    def __enter__(self) -> "CameraCapture":
        self.open()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.release()
