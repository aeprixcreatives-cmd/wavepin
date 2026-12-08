"""
Person Detector module for Wavepin CV Module.
Supports Ultralytics YOLOv8 (.pt), lightweight ONNX Runtime (.onnx),
and zero-dependency OpenCV HOG fallback ('hog') for CPU demos.
"""

from dataclasses import dataclass
from typing import List, Tuple, Optional
import cv2
import numpy as np

try:
    from ultralytics import YOLO
except ImportError:
    YOLO = None  # Optional: lightweight setups use ONNX or OpenCV HOG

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
    """Person detector supporting YOLOv8, ONNX Runtime, and OpenCV HOG."""

    def __init__(
        self,
        model_path: str = "hog",
        confidence_threshold: float = 0.45,
        iou_threshold: float = 0.50,
        target_classes: Optional[List[int]] = None,
    ):
        self.model_path = model_path
        self.confidence_threshold = confidence_threshold
        self.iou_threshold = iou_threshold
        self.target_classes = target_classes if target_classes is not None else [0]
        self._backend = "yolo"
        self.model = None
        self._onnx_session = None
        self._hog = None

        logger.info(
            "loading_detector_model",
            model_path=self.model_path,
            confidence_threshold=self.confidence_threshold,
            iou_threshold=self.iou_threshold,
        )

        if self.model_path.lower() == "hog":
            self._init_hog()
        elif self.model_path.lower().endswith(".onnx") and YOLO is None:
            self._init_onnx()
        elif YOLO is not None:
            self.model = YOLO(self.model_path)
            self._backend = "yolo"
            logger.info("yolo_model_loaded_successfully", model_path=self.model_path)
        else:
            logger.warning(
                "ultralytics_not_installed_falling_back_to_hog",
                requested_model=self.model_path,
            )
            self._init_hog()

    def _init_hog(self) -> None:
        self._hog = cv2.HOGDescriptor()
        self._hog.setSVMDetector(cv2.HOGDescriptor_getDefaultPeopleDetector())
        self._backend = "hog"
        logger.info("opencv_hog_detector_ready")

    def _init_onnx(self) -> None:
        import onnxruntime as ort

        self._onnx_session = ort.InferenceSession(
            self.model_path,
            providers=["CPUExecutionProvider"],
        )
        self._backend = "onnx"
        logger.info("onnx_detector_loaded", model_path=self.model_path)

    def detect(self, frame: np.ndarray) -> List[Detection]:
        if frame is None or frame.size == 0:
            return []

        if self._backend == "hog":
            return self._detect_hog(frame)
        if self._backend == "onnx":
            return self._detect_onnx(frame)
        return self._detect_yolo(frame)

    def _detect_yolo(self, frame: np.ndarray) -> List[Detection]:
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

            if boxes is None or getattr(boxes, "xyxy", None) is None:
                return detections

            xyxy = boxes.xyxy.cpu().numpy()
            if len(xyxy) == 0:
                return detections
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

    def _detect_hog(self, frame: np.ndarray) -> List[Detection]:
        try:
            rects, weights = self._hog.detectMultiScale(
                frame,
                winStride=(8, 8),
                padding=(8, 8),
                scale=1.05,
            )
            detections: List[Detection] = []
            for (x, y, w, h), weight in zip(rects, weights):
                conf = float(min(1.0, max(0.0, weight)))
                if conf >= self.confidence_threshold:
                    detections.append(
                        Detection(
                            bbox=(float(x), float(y), float(x + w), float(y + h)),
                            confidence=conf,
                            class_id=0,
                            label="person",
                        )
                    )
            return detections
        except Exception as e:
            logger.exception("hog_detection_error", error=str(e))
            return []

    def _detect_onnx(self, frame: np.ndarray) -> List[Detection]:
        """Run YOLOv8-format ONNX inference using onnxruntime + OpenCV NMS."""
        try:
            input_meta = self._onnx_session.get_inputs()[0]
            in_h = int(input_meta.shape[2]) if len(input_meta.shape) >= 4 and isinstance(input_meta.shape[2], int) else 640
            in_w = int(input_meta.shape[3]) if len(input_meta.shape) >= 4 and isinstance(input_meta.shape[3], int) else 640

            orig_h, orig_w = frame.shape[:2]
            resized = cv2.resize(frame, (in_w, in_h))
            rgb = cv2.cvtColor(resized, cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0
            blob = np.transpose(rgb, (2, 0, 1))[np.newaxis, ...]

            outputs = self._onnx_session.run(None, {input_meta.name: blob})
            preds = np.squeeze(outputs[0])
            if preds.ndim == 2 and preds.shape[0] < preds.shape[1]:
                preds = preds.T  # (N, 4 + num_classes)

            boxes_xywh = []
            scores = []
            class_ids = []
            scale_x = orig_w / float(in_w)
            scale_y = orig_h / float(in_h)

            for row in preds:
                cls_scores = row[4:]
                cls_id = int(np.argmax(cls_scores))
                conf = float(cls_scores[cls_id])
                if cls_id in self.target_classes and conf >= self.confidence_threshold:
                    cx, cy, bw, bh = row[:4]
                    x1 = (cx - bw / 2.0) * scale_x
                    y1 = (cy - bh / 2.0) * scale_y
                    boxes_xywh.append([x1, y1, bw * scale_x, bh * scale_y])
                    scores.append(conf)
                    class_ids.append(cls_id)

            if not boxes_xywh:
                return []

            indices = cv2.dnn.NMSBoxes(
                boxes_xywh, scores, self.confidence_threshold, self.iou_threshold
            )
            detections: List[Detection] = []
            for idx in np.array(indices).flatten():
                x1, y1, bw, bh = boxes_xywh[idx]
                detections.append(
                    Detection(
                        bbox=(float(x1), float(y1), float(x1 + bw), float(y1 + bh)),
                        confidence=float(scores[idx]),
                        class_id=class_ids[idx],
                        label="person",
                    )
                )
            return detections
        except Exception as e:
            logger.exception("onnx_detection_error", error=str(e))
            return []
