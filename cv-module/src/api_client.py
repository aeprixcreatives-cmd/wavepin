"""
Backend API Client module for PasaHero CV Module.
Dispatches passenger counting events, device heartbeats, and alert telemetry via HTTPX.
"""

import time
from typing import Any, Dict, List, Optional
import httpx

from .utils.logger import get_logger

logger = get_logger("pasahero_cv.api_client")


class APIClient:
    """Handles communication with the PasaHero backend service."""

    def __init__(
        self,
        base_url: str = "http://localhost:4000/api/v1",
        device_id: str = "cv-edge-001",
        vehicle_id: str = "veh-001",
        device_key: str = "",
        events_endpoint: str = "/cv/detect",
        heartbeat_endpoint: str = "/cv/heartbeat",
        snapshot_endpoint: str = "/events/snapshot",
        timeout_seconds: float = 5.0,
        max_retries: int = 3,
        retry_delay_seconds: float = 2.0,
    ):
        """Initialize API client.

        Args:
            base_url: Base backend URL.
            device_id: Unique hardware identifier for edge device.
            vehicle_id: Vehicle ID this device is mounted in.
            device_key: Authentication secret key for the device.
            events_endpoint: API route for passenger CV events.
            heartbeat_endpoint: API route for device telemetry.
            snapshot_endpoint: API route for uploading evidence snapshots.
            timeout_seconds: Request timeout in seconds.
            max_retries: Retry attempts on transient network errors.
            retry_delay_seconds: Seconds to wait between retries.
        """
        self.base_url = base_url.rstrip("/")
        self.device_id = device_id
        self.vehicle_id = vehicle_id
        self.device_key = device_key
        self.events_endpoint = events_endpoint
        self.heartbeat_endpoint = heartbeat_endpoint
        self.snapshot_endpoint = snapshot_endpoint
        self.timeout_seconds = timeout_seconds
        self.max_retries = max_retries
        self.retry_delay_seconds = retry_delay_seconds

        self._headers = {
            "Content-Type": "application/json",
            "X-Device-Id": self.device_id,
            "X-Device-Key": self.device_key,
            "X-Api-Key": self.device_key,
        }

        self.client = httpx.Client(
            base_url=self.base_url,
            headers=self._headers,
            timeout=self.timeout_seconds,
        )

    def send_event(self, event_dict: Dict[str, Any]) -> bool:
        """Send a single passenger count event to the backend.

        Args:
            event_dict: Serialized event payload.

        Returns:
            True if successfully received by backend, False otherwise.
        """
        # Ensure device and vehicle identifiers are populated
        event_dict.setdefault("deviceId", self.device_id)
        event_dict.setdefault("vehicleId", self.vehicle_id)

        for attempt in range(1, self.max_retries + 1):
            try:
                response = self.client.post(self.events_endpoint, json=event_dict)
                if response.status_code in (200, 201):
                    logger.info("event_sent_successfully", event_type=event_dict.get("eventType"), attempt=attempt)
                    return True
                else:
                    logger.warning(
                        "backend_returned_error_status",
                        status_code=response.status_code,
                        response=response.text,
                        attempt=attempt,
                    )
            except (httpx.RequestError, httpx.TimeoutException) as err:
                logger.warning("network_error_sending_event", error=str(err), attempt=attempt)

            if attempt < self.max_retries:
                time.sleep(self.retry_delay_seconds)

        logger.error("failed_to_send_event_after_retries", event=event_dict)
        return False

    def send_batch_events(self, events: List[Dict[str, Any]]) -> bool:
        """Send a batch of passenger count events."""
        if not events:
            return True

        payload = {
            "deviceId": self.device_id,
            "vehicleId": self.vehicle_id,
            "events": events,
        }

        for attempt in range(1, self.max_retries + 1):
            try:
                response = self.client.post(f"{self.events_endpoint}/batch", json=payload)
                if response.status_code in (200, 201):
                    logger.info("batch_events_sent_successfully", count=len(events))
                    return True
            except Exception as err:
                logger.warning("batch_send_error", error=str(err), attempt=attempt)

            if attempt < self.max_retries:
                time.sleep(self.retry_delay_seconds)

        return False

    def send_heartbeat(self, status_data: Dict[str, Any]) -> bool:
        """Send periodic device status heartbeat to backend telemetry.

        Args:
            status_data: Device diagnostics (FPS, CPU temp, camera status, counts).
        """
        payload = {
            "deviceId": self.device_id,
            "vehicleId": self.vehicle_id,
            "timestamp": time.time(),
            **status_data,
        }

        try:
            response = self.client.post(self.heartbeat_endpoint, json=payload)
            return response.status_code in (200, 204)
        except Exception as e:
            logger.debug("heartbeat_failed", error=str(e))
            return False

    def upload_snapshot(self, event_id: str, image_bytes: bytes) -> Optional[str]:
        """Upload JPEG snapshot evidence to backend.

        Returns:
            Snapshot URL if successful, None otherwise.
        """
        try:
            files = {"file": ("snapshot.jpg", image_bytes, "image/jpeg")}
            data = {"deviceId": self.device_id, "eventId": event_id}
            response = self.client.post(self.snapshot_endpoint, data=data, files=files)
            if response.status_code in (200, 201):
                res_json = response.json()
                return res_json.get("url")
        except Exception as err:
            logger.exception("snapshot_upload_failed", error=str(err))

        return None

    def close(self) -> None:
        """Close HTTP client connection pool."""
        self.client.close()
