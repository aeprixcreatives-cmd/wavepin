"""
Person Tracker module using ByteTrack / Supervision for PasaHero CV Module.
Maintains continuous identity IDs for passengers moving through the door vestibule.
"""

from dataclasses import dataclass, field
from typing import List, Tuple, Optional, Dict
import numpy as np

try:
    import supervision as sv
    SUPERVISION_AVAILABLE = True
except ImportError:
    sv = None
    SUPERVISION_AVAILABLE = False

from .detector import Detection
from .utils.logger import get_logger

logger = get_logger("pasahero_cv.tracker")


@dataclass
class TrackedObject:
    """Represents a tracked person with persistent identifier and movement history."""
    track_id: int
    bbox: Tuple[float, float, float, float]  # (x1, y1, x2, y2)
    confidence: float
    history: List[Tuple[float, float]] = field(default_factory=list)  # Centroid history

    @property
    def centroid(self) -> Tuple[float, float]:
        """Current bounding box centroid (x, y)."""
        x1, y1, x2, y2 = self.bbox
        return ((x1 + x2) / 2.0, (y1 + y2) / 2.0)

    @property
    def previous_centroid(self) -> Optional[Tuple[float, float]]:
        """Centroid from previous step for direction vector computation."""
        if len(self.history) >= 2:
            return self.history[-2]
        return None


class PersonTracker:
    """Multi-object tracker assigning persistent IDs across video frames."""

    def __init__(
        self,
        track_thresh: float = 0.45,
        track_buffer: int = 30,
        match_thresh: float = 0.80,
        frame_rate: int = 30,
    ):
        """Initialize tracker.

        Args:
            track_thresh: Detection score threshold to initiate tracking.
            track_buffer: Number of frames to retain lost tracks.
            match_thresh: IoU assignment threshold.
            frame_rate: Expected video frame rate.
        """
        self.track_thresh = track_thresh
        self.track_buffer = track_buffer
        self.match_thresh = match_thresh
        self.frame_rate = frame_rate

        self.track_history: Dict[int, List[Tuple[float, float]]] = {}
        self.max_history_length: int = 60

        if SUPERVISION_AVAILABLE:
            logger.info("using_supervision_bytetrack")
            self.tracker = sv.ByteTrack(
                track_activation_threshold=self.track_thresh,
                lost_track_buffer=self.track_buffer,
                minimum_matching_threshold=self.match_thresh,
                frame_rate=self.frame_rate,
            )
        else:
            logger.warning("supervision_not_found_using_fallback_centroid_tracker")
            self.tracker = None
            self._next_id = 1
            self._active_tracks: Dict[int, Tuple[float, float, float, float]] = {}

    def update(self, detections: List[Detection], frame: Optional[np.ndarray] = None) -> List[TrackedObject]:
        """Update tracker state with new bounding box detections.

        Args:
            detections: List of Detection instances from PersonDetector.
            frame: Optional current video frame.

        Returns:
            List of currently active TrackedObject items with track IDs.
        """
        tracked_objects: List[TrackedObject] = []

        if not detections:
            # Even with no detections, ByteTrack updates internal lost counters
            if SUPERVISION_AVAILABLE and self.tracker:
                empty_sv_detections = sv.Detections.empty()
                self.tracker.update_with_detections(empty_sv_detections)
            elif not SUPERVISION_AVAILABLE or self.tracker is None:
                self._active_tracks.clear()
            return tracked_objects

        if SUPERVISION_AVAILABLE and self.tracker is not None:
            # Convert detections to Supervision Detections
            xyxy = np.array([d.bbox for d in detections], dtype=np.float32)
            confidence = np.array([d.confidence for d in detections], dtype=np.float32)
            class_id = np.array([d.class_id for d in detections], dtype=int)

            sv_detections = sv.Detections(
                xyxy=xyxy,
                confidence=confidence,
                class_id=class_id,
            )

            tracked_sv_detections = self.tracker.update_with_detections(sv_detections)

            if tracked_sv_detections.tracker_id is not None:
                for idx, track_id in enumerate(tracked_sv_detections.tracker_id):
                    box = tracked_sv_detections.xyxy[idx]
                    conf = float(tracked_sv_detections.confidence[idx]) if tracked_sv_detections.confidence is not None else 1.0
                    bbox = (float(box[0]), float(box[1]), float(box[2]), float(box[3]))

                    t_id = int(track_id)
                    cx, cy = (bbox[0] + bbox[2]) / 2.0, (bbox[1] + bbox[3]) / 2.0

                    if t_id not in self.track_history:
                        self.track_history[t_id] = []
                    self.track_history[t_id].append((cx, cy))
                    if len(self.track_history[t_id]) > self.max_history_length:
                        self.track_history[t_id].pop(0)

                    tracked_objects.append(
                        TrackedObject(
                            track_id=t_id,
                            bbox=bbox,
                            confidence=conf,
                            history=list(self.track_history[t_id]),
                        )
                    )
        else:
            # Fallback IoU tracker stub
            tracked_objects = self._fallback_track(detections)

        # Prune stale history entries not seen in active tracks
        if len(self.track_history) > 500:
            active_set = {obj.track_id for obj in tracked_objects}
            stale_keys = [k for k in self.track_history if k not in active_set]
            for k in stale_keys[: len(self.track_history) - 500]:
                self.track_history.pop(k, None)

        return tracked_objects

    def _fallback_track(self, detections: List[Detection]) -> List[TrackedObject]:
        """Lightweight centroid/IoU matching fallback when supervision is absent."""
        tracked_objects = []
        new_active = {}

        for det in detections:
            matched_id = None
            best_dist = float("inf")
            cx, cy = det.centroid

            for t_id, prev_box in self._active_tracks.items():
                prev_cx = (prev_box[0] + prev_box[2]) / 2.0
                prev_cy = (prev_box[1] + prev_box[3]) / 2.0
                dist = ((cx - prev_cx) ** 2 + (cy - prev_cy) ** 2) ** 0.5
                if dist < 80.0 and dist < best_dist:
                    best_dist = dist
                    matched_id = t_id

            if matched_id is None:
                matched_id = self._next_id
                self._next_id += 1

            new_active[matched_id] = det.bbox
            if matched_id not in self.track_history:
                self.track_history[matched_id] = []
            self.track_history[matched_id].append((cx, cy))
            if len(self.track_history[matched_id]) > self.max_history_length:
                self.track_history[matched_id].pop(0)

            tracked_objects.append(
                TrackedObject(
                    track_id=matched_id,
                    bbox=det.bbox,
                    confidence=det.confidence,
                    history=list(self.track_history[matched_id]),
                )
            )

        self._active_tracks = new_active
        return tracked_objects
