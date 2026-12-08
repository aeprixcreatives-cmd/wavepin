"""
ROI (Region of Interest) Line Configuration Utilities.
Handles line definitions, coordinate transformations, and geometric tests.
"""

from dataclasses import dataclass
from typing import Tuple, Optional, Dict, Any
import yaml


@dataclass
class Point:
    """Represents a 2D coordinate point."""
    x: float
    y: float

    def to_tuple(self) -> Tuple[int, int]:
        """Convert point to integer tuple for OpenCV drawing."""
        return int(round(self.x)), int(round(self.y))


@dataclass
class ROILine:
    """Represents a directional counting trigger line defined by two endpoints."""
    p1: Point
    p2: Point
    direction_in: str = "down"  # "down", "up", "left", "right"
    direction_out: str = "up"
    hysteresis_distance_px: float = 25.0

    def get_signed_distance(self, pt: Point) -> float:
        """Calculate signed perpendicular distance from point to the directed line p1 -> p2.

        A positive distance means one side, negative means the other side.
        Distance = ((p2.x - p1.x)*(p1.y - pt.y) - (p1.x - pt.x)*(p2.y - p1.y)) / length(p1, p2)
        """
        dx = self.p2.x - self.p1.x
        dy = self.p2.y - self.p1.y
        line_len_sq = dx * dx + dy * dy
        if line_len_sq == 0:
            return 0.0

        # Cross product (p2 - p1) x (pt - p1)
        cross = (self.p2.x - self.p1.x) * (pt.y - self.p1.y) - (self.p2.y - self.p1.y) * (pt.x - self.p1.x)
        return cross / (line_len_sq ** 0.5)

    def determine_side(self, pt: Point) -> int:
        """Determine which side of the line the point is on.

        Returns:
            +1 if on the positive side,
            -1 if on the negative side,
             0 if directly on the line or within hysteresis deadband.
        """
        dist = self.get_signed_distance(pt)
        deadband = max(0.0, float(self.hysteresis_distance_px))
        if abs(dist) < deadband:
            return 0
        return 1 if dist > 0 else -1

    def is_near_segment(self, pt: Point, margin_px: float = 20.0) -> bool:
        """Check whether the point's projection falls along the finite segment p1 -> p2."""
        dx = self.p2.x - self.p1.x
        dy = self.p2.y - self.p1.y
        line_len_sq = dx * dx + dy * dy
        if line_len_sq == 0:
            return False

        t = ((pt.x - self.p1.x) * dx + (pt.y - self.p1.y) * dy) / line_len_sq
        margin_ratio = max(0.0, float(margin_px)) / (line_len_sq ** 0.5)
        return -margin_ratio <= t <= 1.0 + margin_ratio

    def denormalize(self, frame_width: int, frame_height: int) -> "ROILine":
        """Convert normalized (0.0 to 1.0) coordinates to absolute pixel coordinates."""
        return ROILine(
            p1=Point(self.p1.x * frame_width, self.p1.y * frame_height),
            p2=Point(self.p2.x * frame_width, self.p2.y * frame_height),
            direction_in=self.direction_in,
            direction_out=self.direction_out,
            hysteresis_distance_px=self.hysteresis_distance_px,
        )


def load_roi_from_config(config_dict: Dict[str, Any], frame_width: Optional[int] = None, frame_height: Optional[int] = None) -> ROILine:
    """Load ROI Line configuration from counter config block."""
    counter_cfg = config_dict.get("counter", {})
    roi_cfg = counter_cfg.get("roi_line", {})
    p1_data = roi_cfg.get("p1", [0, 0])
    p2_data = roi_cfg.get("p2", [640, 480])

    p1 = Point(float(p1_data[0]), float(p1_data[1]))
    p2 = Point(float(p2_data[0]), float(p2_data[1]))

    line = ROILine(
        p1=p1,
        p2=p2,
        direction_in=counter_cfg.get("direction_in", "down"),
        direction_out=counter_cfg.get("direction_out", "up"),
        hysteresis_distance_px=counter_cfg.get("hysteresis_distance_px", 25.0),
    )

    if counter_cfg.get("use_normalized_coordinates", False) and frame_width and frame_height:
        line = line.denormalize(frame_width, frame_height)

    return line


def save_roi_to_yaml(filepath: str, roi_line: ROILine) -> None:
    """Save calibrated ROI line endpoints back to YAML file.

    TODO: Implement atomic YAML patch preservation of comments.
    """
    with open(filepath, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f) or {}

    if "counter" not in data:
        data["counter"] = {}

    data["counter"]["roi_line"] = {
        "p1": [int(roi_line.p1.x), int(roi_line.p1.y)],
        "p2": [int(roi_line.p2.x), int(roi_line.p2.y)],
    }

    with open(filepath, "w", encoding="utf-8") as f:
        yaml.safe_dump(data, f, default_flow_style=False)
