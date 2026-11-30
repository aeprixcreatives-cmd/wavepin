"""
Tests for PersonDetector component of PasaHero CV Module.
"""

import numpy as np
import pytest
from unittest.mock import MagicMock, patch

from src.detector import PersonDetector, Detection


def test_detection_dataclass():
    """Verify Detection dataclass centroid calculation."""
    det = Detection(bbox=(100.0, 100.0, 200.0, 300.0), confidence=0.88, class_id=0)
    assert det.centroid == (150.0, 200.0)
    assert det.label == "person"
    assert det.confidence == 0.88


def test_detector_empty_frame():
    """Verify detector safely handles empty or None frames."""
    with patch("src.detector.YOLO") as mock_yolo:
        detector = PersonDetector(model_path="dummy.pt")
        empty_frame = np.array([])
        results = detector.detect(empty_frame)
        assert results == []

        none_results = detector.detect(None)
        assert none_results == []


def test_detector_inference_stub():
    """Test detector returns structured Detection list from YOLO output."""
    with patch("src.detector.YOLO") as mock_yolo:
        mock_instance = MagicMock()
        mock_yolo.return_value = mock_instance

        # Mock YOLO predict return format
        mock_box = MagicMock()
        mock_box.xyxy.cpu().numpy.return_value = np.array([[50.0, 50.0, 150.0, 250.0]])
        mock_box.conf.cpu().numpy.return_value = np.array([0.92])
        mock_box.cls.cpu().numpy.return_value = np.array([0])

        mock_result = MagicMock()
        mock_result.boxes = mock_box
        mock_instance.predict.return_value = [mock_result]

        detector = PersonDetector(model_path="mock.pt")
        test_frame = np.zeros((480, 640, 3), dtype=np.uint8)
        detections = detector.detect(test_frame)

        assert len(detections) == 1
        d = detections[0]
        assert d.bbox == (50.0, 50.0, 150.0, 250.0)
        assert d.confidence == pytest.approx(0.92, 0.01)
        assert d.class_id == 0
        assert d.centroid == (100.0, 150.0)
