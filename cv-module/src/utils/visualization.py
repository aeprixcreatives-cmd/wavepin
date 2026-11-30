"""
Debug visualization utilities for PasaHero CV Module.
Draws bounding boxes, track IDs, ROI counting lines, and HUD overlays on video frames.
"""

from typing import List, Optional, Tuple, Any
import cv2
import numpy as np

from .roi_config import ROILine


class FrameVisualizer:
    """Visualizes detections, track trails, ROI boundaries, and metrics on image frames."""

    def __init__(self, font_scale: float = 0.6, thickness: int = 2):
        self.font_scale = font_scale
        self.thickness = thickness
        self.font = cv2.FONT_HERSHEY_SIMPLEX

        # Color palette (BGR)
        self.color_box = (0, 255, 128)        # Light Green
        self.color_text = (255, 255, 255)     # White
        self.color_bg = (40, 40, 40)          # Dark Grey
        self.color_roi = (0, 165, 255)        # Orange
        self.color_roi_active = (0, 0, 255)   # Red
        self.color_hud = (20, 20, 20)         # Semi-opaque black

    def draw_roi_line(self, frame: np.ndarray, roi_line: ROILine, is_active: bool = False) -> np.ndarray:
        """Draw the ROI boundary line and entry/exit orientation labels."""
        color = self.color_roi_active if is_active else self.color_roi
        p1 = roi_line.p1.to_tuple()
        p2 = roi_line.p2.to_tuple()

        # Draw line
        cv2.line(frame, p1, p2, color, thickness=3, lineType=cv2.LINE_AA)

        # Draw endpoints
        cv2.circle(frame, p1, radius=6, color=(255, 0, 0), thickness=-1)
        cv2.circle(frame, p2, radius=6, color=(0, 0, 255), thickness=-1)

        # Draw line direction annotations
        mid_x = int((p1[0] + p2[0]) / 2)
        mid_y = int((p1[1] + p2[1]) / 2)
        cv2.putText(
            frame,
            f"ROI LINE [IN: {roi_line.direction_in} / OUT: {roi_line.direction_out}]",
            (mid_x - 120, mid_y - 10),
            self.font,
            0.5,
            color,
            1,
            cv2.LINE_AA,
        )
        return frame

    def draw_tracked_persons(
        self,
        frame: np.ndarray,
        tracked_objects: List[Any],
    ) -> np.ndarray:
        """Draw bounding boxes and track ID tags for active tracks.

        Args:
            frame: Video frame in BGR format.
            tracked_objects: List of TrackedObject items with (track_id, bbox, confidence).
        """
        for obj in tracked_objects:
            x1, y1, x2, y2 = [int(v) for v in obj.bbox]
            track_id = obj.track_id
            conf = getattr(obj, "confidence", 1.0)

            # Draw bounding box
            cv2.rectangle(frame, (x1, y1), (x2, y2), self.color_box, self.thickness)

            # Draw centroid
            cx, cy = int((x1 + x2) / 2), int((y1 + y2) / 2)
            cv2.circle(frame, (cx, cy), radius=4, color=(0, 255, 255), thickness=-1)

            # Label box
            label = f"ID: {track_id} ({conf:.2f})"
            (w, h), _ = cv2.getTextSize(label, self.font, self.font_scale, 1)
            cv2.rectangle(frame, (x1, y1 - h - 6), (x1 + w + 4, y1), self.color_box, -1)
            cv2.putText(
                frame,
                label,
                (x1 + 2, y1 - 4),
                self.font,
                self.font_scale,
                (0, 0, 0),
                1,
                cv2.LINE_AA,
            )

        return frame

    def draw_hud(
        self,
        frame: np.ndarray,
        fps: float,
        boarded_count: int,
        alighted_count: int,
        device_id: str = "edge-01",
    ) -> np.ndarray:
        """Overlay Head-Up Display (HUD) showing counts, FPS, and status."""
        h, w = frame.shape[:2]

        # Draw top semi-transparent HUD banner
        overlay = frame.copy()
        cv2.rectangle(overlay, (0, 0), (w, 45), self.color_hud, -1)
        cv2.addWeighted(overlay, 0.7, frame, 0.3, 0, frame)

        # Render status texts
        net_passengers = max(0, boarded_count - alighted_count)
        status_text = (
            f"PasaHero CV | Dev: {device_id} | FPS: {fps:.1f} | "
            f"BOARDED: {boarded_count} | ALIGHTED: {alighted_count} | ON-BOARD: {net_passengers}"
        )

        cv2.putText(
            frame,
            status_text,
            (15, 28),
            self.font,
            0.55,
            self.color_text,
            1,
            cv2.LINE_AA,
        )
        return frame
