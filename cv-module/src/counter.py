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
        """Serialize event to API payload dictionary."""
        return {
            "vehicleId": vehicle_id,
            "deviceId": device_id,
            "eventType": self.event_type.value,
            "trackId": self.track_id,
            "timestamp": self.timestamp,
            "confidence": round(self.confidence, 4),
            "coordinates": {
                "x": round(self.centroid[0], 2),
                "y": round(self.centroid[1], 2),
            },
        }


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
        self._last_known_side: Dict[int, int] = {}  # track_id -> side (+1 or -1)

    def reset_counts(self) -> None:
        """Reset total passenger counters."""
        self.boarded_count = 0
        self.alighted_count = 0
        self._counted_tracks.clear()
        self._last_known_side.clear()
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

        for obj in tracked_objects:
            track_id = obj.track_id
            cx, cy = obj.centroid
            current_point = Point(cx, cy)

            current_side = self.roi_line.determine_side(current_point)

            if current_side == 0:
                # Within deadband/hysteresis line zone, maintain previous side state
                continue

            previous_side = self._last_known_side.get(track_id)

            if previous_side is not None and previous_side != current_side:
                # Track crossed the line! Check if already counted
                if track_id not in self._counted_tracks:
                    event_type = self._classify_crossing(previous_side, current_side, obj)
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

            # Update recorded side
            self._last_known_side[track_id] = current_side

        return new_events

    def _classify_crossing(
        self,
        from_side: int,
        to_side: int,
        obj: TrackedObject,
    ) -> Optional[PassengerEventType]:
        """Classify direction of crossing based on line orientation and movement vector."""
        # By convention:
        # If moving from positive side (+1) to negative side (-1) -> BOARDING
        # If moving from negative side (-1) to positive side (+1) -> ALIGHTING
        # (This matches standard camera mounting where outer street is side +1 and bus interior is -1)
        if from_side > 0 and to_side < 0:
            return PassengerEventType.BOARDING
        elif from_side < 0 and to_side > 0:
            return PassengerEventType.ALIGHTING
        return None
