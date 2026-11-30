"""
Snapshot Capture module for PasaHero CV Module.
Captures and compresses visual evidence frames upon passenger boarding/alighting events.
"""

import os
import time
from typing import Optional, Tuple
import cv2
import numpy as np

from .utils.logger import get_logger

logger = get_logger("pasahero_cv.snapshot")


class SnapshotCapture:
    """Captures, compresses, and persists JPEG snapshot evidence for passenger events."""

    def __init__(
        self,
        enabled: bool = True,
        quality: int = 80,
        max_width: int = 640,
        save_local_copy: bool = False,
        local_storage_dir: str = "./snapshots",
    ):
        """Initialize SnapshotCapture.

        Args:
            enabled: Whether snapshots are active.
            quality: JPEG compression quality (1-100).
            max_width: Maximum width to downscale image for bandwidth efficiency.
            save_local_copy: Whether to store files on edge disk.
            local_storage_dir: Local directory for image backups.
        """
        self.enabled = enabled
        self.quality = quality
        self.max_width = max_width
        self.save_local_copy = save_local_copy
        self.local_storage_dir = local_storage_dir

        if self.save_local_copy and not os.path.exists(self.local_storage_dir):
            try:
                os.makedirs(self.local_storage_dir, exist_ok=True)
            except OSError as e:
                logger.warning("failed_creating_snapshot_dir", error=str(e))

    def capture_and_compress(
        self,
        frame: np.ndarray,
        bbox: Optional[Tuple[float, float, float, float]] = None,
        event_name: str = "event",
    ) -> Optional[bytes]:
        """Downscale, compress, and optionally save a snapshot frame.

        Args:
            frame: Raw BGR video frame.
            bbox: Optional bounding box to highlight on snapshot.
            event_name: Tag for local filename naming.

        Returns:
            JPEG compressed image bytes, or None if disabled/failed.
        """
        if not self.enabled or frame is None or frame.size == 0:
            return None

        try:
            snapshot_img = frame.copy()

            # Highlight bounding box on evidence photo if provided
            if bbox is not None:
                x1, y1, x2, y2 = [int(v) for v in bbox]
                cv2.rectangle(snapshot_img, (x1, y1), (x2, y2), (0, 255, 255), 2)

            h, w = snapshot_img.shape[:2]
            if w > self.max_width:
                scale = self.max_width / float(w)
                new_h = int(h * scale)
                snapshot_img = cv2.resize(snapshot_img, (self.max_width, new_h), interpolation=cv2.INTER_AREA)

            # Compress as JPEG
            encode_params = [int(cv2.IMWRITE_JPEG_QUALITY), self.quality]
            success, encoded_img = cv2.imencode(".jpg", snapshot_img, encode_params)
            if not success:
                logger.error("jpeg_encoding_failed")
                return None

            img_bytes = encoded_img.tobytes()

            if self.save_local_copy:
                filename = f"{int(time.time())}_{event_name}.jpg"
                filepath = os.path.join(self.local_storage_dir, filename)
                with open(filepath, "wb") as f:
                    f.write(img_bytes)

            return img_bytes

        except Exception as e:
            logger.exception("snapshot_capture_error", error=str(e))
            return None
