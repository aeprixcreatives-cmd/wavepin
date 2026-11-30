"""
Health check HTTP server for PasaHero CV Module.
Provides lightweight Flask daemon endpoint for Docker/Kubernetes health probes and edge monitoring.
"""

from dataclasses import dataclass, field
import threading
import time
from typing import Optional
from flask import Flask, jsonify

from .utils.logger import get_logger

logger = get_logger("pasahero_cv.health")


@dataclass
class HealthState:
    """Thread-safe state container tracking operational metrics."""
    device_id: str = "cv-edge-001"
    vehicle_id: str = "veh-001"
    status: str = "initializing"
    fps: float = 0.0
    boarded_count: int = 0
    alighted_count: int = 0
    camera_connected: bool = False
    detector_loaded: bool = False
    start_time: float = field(default_factory=time.time)
    last_event_time: Optional[float] = None

    @property
    def uptime_seconds(self) -> float:
        """Elapsed uptime in seconds."""
        return time.time() - self.start_time

    def to_dict(self) -> dict:
        """Convert state to serializable dictionary."""
        return {
            "status": self.status,
            "deviceId": self.device_id,
            "vehicleId": self.vehicle_id,
            "uptimeSeconds": round(self.uptime_seconds, 1),
            "cameraConnected": self.camera_connected,
            "detectorLoaded": self.detector_loaded,
            "currentFps": round(self.fps, 2),
            "passengers": {
                "boarded": self.boarded_count,
                "alighted": self.alighted_count,
                "onboard": max(0, self.boarded_count - self.alighted_count),
            },
            "lastEventTime": self.last_event_time,
        }


def create_health_app(state: HealthState) -> Flask:
    """Factory creating Flask health service application."""
    app = Flask("pasahero_health")

    @app.route("/health", methods=["GET"])
    def health_check():
        """Liveness / Readiness probe."""
        is_healthy = state.camera_connected and state.detector_loaded
        http_code = 200 if is_healthy else 503
        data = state.to_dict()
        data["healthy"] = is_healthy
        return jsonify(data), http_code

    @app.route("/metrics", methods=["GET"])
    def metrics():
        """Key-value diagnostic metrics."""
        return jsonify(state.to_dict()), 200

    @app.route("/live", methods=["GET"])
    def liveness():
        """Basic liveness ping."""
        return jsonify({"status": "alive"}), 200

    return app


def start_health_server(
    host: str = "0.0.0.0",
    port: int = 8080,
    state: Optional[HealthState] = None,
) -> threading.Thread:
    """Launch Flask health check server in background daemon thread.

    Args:
        host: Interface binding address.
        port: Listening HTTP port.
        state: Shared HealthState metrics holder.

    Returns:
        Running daemon thread.
    """
    if state is None:
        state = HealthState()

    app = create_health_app(state)

    def _run():
        logger.info("starting_health_server", host=host, port=port)
        # werkzeug handles serving
        app.run(host=host, port=port, debug=False, use_reloader=False)

    server_thread = threading.Thread(target=_run, daemon=True, name="HealthServerDaemon")
    server_thread.start()
    return server_thread
