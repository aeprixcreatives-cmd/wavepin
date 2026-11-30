"""
Person Detector module using Ultralytics YOLOv8 for PasaHero CV Module.
Detects human passengers in video frames and outputs bounding boxes with confidence scores.
"""

from dataclasses import dataclass
from typing import List, Tuple, Optional
import numpy as np
from ultralytics import YOLO

from .utils.logger import get_logger

logger = get_logger("pasahero_cv.detector")


@dataclass
class Detection:
    """Represents a single object detection bounding box."""
    bbox: Tuple[float, float, float, float]  # (x1, y1, x2, y2)
    confidence: float
    class_id: int
    label: str = "person"

    @property
    def centroid(self) -> Tuple[float, float]:
        """Compute bounding box center point (x, y)."""
        x1, y1, x2, y2 = self.bbox
        return ((x1 + x2) / 2.0, (y1 + y2) / 2.0)


class PersonDetector:
    """YOLOv8 wrapper optimized for passenger body detection."""

    def __init__(
        self,
        model_path: str = "yolov8n.pt",
        confidence_threshold: float = 0.45,
        iou_threshold: float = 0.50,
        target_classes: Optional[List[int]] = None,
    ):
        """Initialize the person detector.

        Args:
            model_path: Path to PyTorch (.pt) or ONNX (.onnx) model file.
            confidence_threshold: Minimum detection confidence threshold.
            iou_threshold: NMS IoU threshold.
            target_classes: Class IDs to retain (default: [0] for COCO 'person').
        """
        self.model_path = model_path
        self.confidence_threshold = confidence_threshold
        self.iou_threshold = iou_threshold
        self.target_classes = target_classes if target_classes is not None else [0]

        logger.info(
            "loading_yolo_model",
            model_path=self.model_path,
            confidence_threshold=self.confidence_threshold,
            iou_threshold=self.iou_threshold,
        )

        try:
            # Ultralytics auto-downloads the model if missing from local path
            self.model = YOLO(self.model_path)
            logger.info("yolo_model_loaded_successfully", model_path=self.model_path)
        except Exception as e:
            logger.exception("failed_loading_yolo_model", model_path=self.model_path, error=str(e))
            raise

    def detect(self, frame: np.ndarray) -> List[Detection]:
        """Run inference on an input frame and extract person detections.

        Args:
            frame: Video frame image in BGR format (OpenCV format).

        Returns:
            List of Detection objects matching target class and confidence threshold.
        """
        if frame is None or frame.size == 0:
            return []

        try:
            results = self.model.predict(
                source=frame,
                conf=self.confidence_threshold,
                iou=self.iou_threshold,
                classes=self.target_classes,
                verbose=False,
            )

            detections: List[Detection] = []
            if not results:
                return detections

            first_result = results[0]
            boxes = first_result.boxes

            if boxes is None or len(boxes) == 0:
                return detections

            # Extract coordinates, scores, and class IDs
            xyxy = boxes.xyxy.cpu().numpy()
            confidences = boxes.conf.cpu().numpy()
            class_ids = boxes.cls.cpu().numpy().astype(int)

            for box, conf, cls_id in zip(xyxy, confidences, class_ids):
                x1, y1, x2, y2 = float(box[0]), float(box[1]), float(box[2]), float(box[3])
                detections.append(
                    Detection(
                        bbox=(x1, y1, x2, y2),
                        confidence=float(conf),
                        class_id=cls_id,
                        label="person",
                    )
                )

            return detections

        except Exception as e:
            logger.exception("detection_inference_error", error=str(e))
            return []
