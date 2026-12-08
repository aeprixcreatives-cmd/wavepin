"""
Door Counter module for PasaHero CV Module.
Detects when passenger track centroids cross the designated ROI boundary line and classifies
movement direction as BOARDING (IN) or ALIGHTING (OUT).
"""

from dataclasses import dataclass
from datetime import datetime, timezone
from enum import Enum
from typing import Callable, Dict, List, Optional, Set, Tuple
import numpy as np

from .tracker import TrackedObject
from .utils.roi_config import ROILine, Point
from .utils.logger import get_logger

logger = get_logger("pasahero_cv.counter")


class PassengerEventType(str, Enum):
    BOARDING = "BOARD"
    ALIGHTING = "ALIGHT"


@dataclass
class PassengerEvent:
    """Event emitted when a passenger crosses the ROI boundary line."""
    event_type: PassengerEventType
    track_id: int
    timestamp: str
    confidence: float
    centroid: Tuple[float, float]
    snapshot_bytes: Optional[bytes] = None

    def to_dict(self, vehicle_id: str = "", device_id: str = "") -> dict:
        """Serialize event to backend-compatible API payload dictionary."""
        direction = "BOARDING" if self.event_type == PassengerEventType.BOARDING else "ALIGHTING"
        return {
            "vehicleId": vehicle_id,
            "deviceId": device_id,
            "direction": direction,
            "eventType": self.event_type.value,
            "count": 1,
            "trackId": str(self.track_id),
            "timestamp": self.timestamp,
            "confidence": round(self.confidence, 4),
            "coordinates": {
                "x": round(self.centroid[0], 2),
                "y": round(self.centroid[1], 2),
            },
        }


_DIRECTION_VECTORS: Dict[str, Tuple[float, float]] = {
    "down": (0.0, 1.0),
    "up": (0.0, -1.0),
    "right": (1.0, 0.0),
    "left": (-1.0, 0.0),
}
MAX_COUNTED_TRACKS = 2000


class DoorCounter:
    """Manages line-crossing passenger counting with hysteresis deadbands to prevent double counts."""

    def __init__(
        self,
        roi_line: ROILine,
        on_event_callback: Optional[Callable[[PassengerEvent], None]] = None,
    ):
        """Initialize DoorCounter.

        Args:
            roi_line: Calibrated ROILine geometry.
            on_event_callback: Optional callback invoked immediately when an event triggers.
        """
        self.roi_line = roi_line
        self.on_event_callback = on_event_callback

        # State tracking
        self.boarded_count: int = 0
        self.alighted_count: int = 0
        self._counted_tracks: Set[int] = set()
        self._counted_track_order: List[int] = []
        self._last_known_side: Dict[int, int] = {}  # track_id -> side (+1 or -1)
        self._last_known_point: Dict[int, Point] = {}

    def reset_counts(self) -> None:
        """Reset total passenger counters."""
        self.boarded_count = 0
        self.alighted_count = 0
        self._counted_tracks.clear()
        self._counted_track_order.clear()
        self._last_known_side.clear()
        self._last_known_point.clear()
        logger.info("counter_reset_completed")

    def process_tracks(
        self,
        tracked_objects: List[TrackedObject],
        frame: Optional[np.ndarray] = None,
    ) -> List[PassengerEvent]:
        """Analyze movements of tracked persons and trigger crossing events.

        Args:
            tracked_objects: Active tracked persons from PersonTracker.
            frame: Optional frame for snapshot attachments.

        Returns:
            List of generated PassengerEvent instances for this frame.
        """
        new_events: List[PassengerEvent] = []
        active_ids = {obj.track_id for obj in tracked_objects}

        # Purge stale track side states
        stale_ids = [t_id for t_id in self._last_known_side if t_id not in active_ids]
        for t_id in stale_ids:
            # Retain in _counted_tracks to prevent recount if track reappears briefly
            self._last_known_side.pop(t_id, None)
            self._last_known_point.pop(t_id, None)

        for obj in tracked_objects:
            track_id = obj.track_id
            cx, cy = obj.centroid
            current_point = Point(cx, cy)

            if not self.roi_line.is_near_segment(current_point):
                continue

            current_side = self.roi_line.determine_side(current_point)

            if current_side == 0:
                # Within deadband/hysteresis line zone, maintain previous side state
                continue

            previous_side = self._last_known_side.get(track_id)
            previous_point = self._last_known_point.get(track_id)

            if previous_side is not None and previous_side != current_side:
                # Track crossed the line! Check if already counted
                if track_id not in self._counted_tracks:
                    event_type = self._classify_crossing(
                        previous_side,
                        current_side,
                        obj,
                        previous_point=previous_point,
                        current_point=current_point,
                    )
                    if event_type:
                        event = PassengerEvent(
                            event_type=event_type,
                            track_id=track_id,
                            timestamp=datetime.now(timezone.utc).isoformat(),
                            confidence=obj.confidence,
                            centroid=(cx, cy),
                        )

                        if event_type == PassengerEventType.BOARDING:
                            self.boarded_count += 1
                        else:
                            self.alighted_count += 1

                        self._counted_tracks.add(track_id)
                        self._counted_track_order.append(track_id)
                        while len(self._counted_track_order) > MAX_COUNTED_TRACKS:
                            oldest = self._counted_track_order.pop(0)
                            self._counted_tracks.discard(oldest)
                        new_events.append(event)

                        logger.info(
                            "passenger_event_detected",
                            event_type=event.event_type.value,
                            track_id=track_id,
                            boarded_total=self.boarded_count,
                            alighted_total=self.alighted_count,
                        )

                        if self.on_event_callback:
                            try:
                                self.on_event_callback(event)
                            except Exception as cb_err:
                                logger.exception("on_event_callback_error", error=str(cb_err))

            # Update recorded side and point
            self._last_known_side[track_id] = current_side
            self._last_known_point[track_id] = current_point

        return new_events

    def _classify_crossing(
        self,
        from_side: int,
        to_side: int,
        obj: TrackedObject,
        previous_point: Optional[Point] = None,
        current_point: Optional[Point] = None,
    ) -> Optional[PassengerEventType]:
        """Classify direction of crossing using configured direction_in / direction_out vectors."""
        if previous_point is not None and current_point is not None:
            dx = current_point.x - previous_point.x
            dy = current_point.y - previous_point.y
        elif obj.previous_centroid is not None:
            px, py = obj.previous_centroid
            cx, cy = obj.centroid
            dx, dy = cx - px, cy - py
        else:
            dx, dy = 0.0, 0.0

        vec_in = _DIRECTION_VECTORS.get(self.roi_line.direction_in.lower())
        vec_out = _DIRECTION_VECTORS.get(self.roi_line.direction_out.lower())
        if vec_in and vec_out and (dx != 0.0 or dy != 0.0):
            dot_in = dx * vec_in[0] + dy * vec_in[1]
            dot_out = dx * vec_out[0] + dy * vec_out[1]
            if dot_in > dot_out and dot_in > 0:
                return PassengerEventType.BOARDING
            if dot_out > dot_in and dot_out > 0:
                return PassengerEventType.ALIGHTING

        if from_side > 0 and to_side < 0:
            return PassengerEventType.BOARDING
        if from_side < 0 and to_side > 0:
            return PassengerEventType.ALIGHTING
        return None
