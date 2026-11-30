"""
Structured logging configuration using structlog for PasaHero CV Module.
"""

import logging
import sys
from typing import Any, Dict
import structlog


def setup_logging(level: str = "INFO", format_type: str = "json") -> structlog.BoundLogger:
    """Configure structured logging for stdout output.

    Args:
        level: Logging level ('DEBUG', 'INFO', 'WARNING', 'ERROR').
        format_type: 'json' for production/cloud logs, 'console' for local dev.

    Returns:
        Configured structlog BoundLogger instance.
    """
    log_level = getattr(logging, level.upper(), logging.INFO)

    shared_processors = [
        structlog.contextvars.merge_contextvars,
        structlog.stdlib.add_logger_name,
        structlog.stdlib.add_log_level,
        structlog.processors.TimeStamper(fmt="iso", utc=True),
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
    ]

    if format_type.lower() == "json":
        renderer = structlog.processors.JSONRenderer()
    else:
        renderer = structlog.dev.ConsoleRenderer(colors=True)

    structlog.configure(
        processors=shared_processors + [
            structlog.stdlib.ProcessorFormatter.wrap_for_formatter,
        ],
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )

    formatter = structlog.stdlib.ProcessorFormatter(
        foreign_pre_chain=shared_processors,
        processors=[
            structlog.stdlib.ProcessorFormatter.remove_processors_meta,
            renderer,
        ],
    )

    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(formatter)

    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.addHandler(handler)
    root_logger.setLevel(log_level)

    # Silence verbose third-party loggers if needed
    logging.getLogger("ultralytics").setLevel(logging.WARNING)
    logging.getLogger("werkzeug").setLevel(logging.WARNING)

    logger = structlog.get_logger("pasahero_cv")
    logger.info("logging_initialized", level=level, format=format_type)
    return logger


def get_logger(name: str = "pasahero_cv") -> structlog.BoundLogger:
    """Retrieve logger instance by module name."""
    return structlog.get_logger(name)
