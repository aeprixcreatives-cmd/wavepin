"""
Interactive ROI (Region of Interest) Calibration Tool for PasaHero.
Allows field technicians to click and define the passenger counting boundary line
on live camera feed and save directly to config.yaml.
"""

import argparse
import sys
from typing import Optional, Tuple
import cv2
import numpy as np
import yaml

from src.camera import CameraCapture
from src.utils.roi_config import ROILine, Point, save_roi_to_yaml, load_roi_from_config


class ROICalibrator:
    """GUI Tool to set ROI line endpoints via mouse clicks."""

    def __init__(self, config_path: str = "config.yaml"):
        self.config_path = config_path
        with open(config_path, "r", encoding="utf-8") as f:
            self.config = yaml.safe_load(f) or {}

        cam_cfg = self.config.get("camera", {})
        self.camera = CameraCapture(
            source=cam_cfg.get("source", 0),
            width=cam_cfg.get("width", 1280),
            height=cam_cfg.get("height", 720),
        )

        existing_line = load_roi_from_config(self.config)
        self.p1: Optional[Point] = existing_line.p1
        self.p2: Optional[Point] = existing_line.p2
        self.click_stage = 0  # 0: waiting p1, 1: waiting p2, 2: completed

        self.window_name = "PasaHero - ROI Calibration Tool"

    def mouse_callback(self, event, x, y, flags, param):
        """Handle mouse clicks for selecting line points."""
        if event == cv2.EVENT_LBUTTONDOWN:
            if self.click_stage == 0 or self.click_stage == 2:
                self.p1 = Point(float(x), float(y))
                self.p2 = None
                self.click_stage = 1
                print(f"[+] Point 1 set at: ({x}, {y})")
            elif self.click_stage == 1:
                self.p2 = Point(float(x), float(y))
                self.click_stage = 2
                print(f"[+] Point 2 set at: ({x}, {y})")

    def run(self):
        """Run interactive calibration loop."""
        if not self.camera.open():
            print("[-] Error opening camera.")
            return

        cv2.namedWindow(self.window_name)
        cv2.setMouseCallback(self.window_name, self.mouse_callback)

        print("==================================================")
        print("  PasaHero ROI Line Calibration Tool")
        print("==================================================")
        print("  - Left click 1st time: set start point P1 (Blue)")
        print("  - Left click 2nd time: set end point P2 (Red)")
        print("  - Press 's' to SAVE to config.yaml")
        print("  - Press 'r' to RESET points")
        print("  - Press 'q' or ESC to EXIT")
        print("==================================================")

        try:
            while True:
                ret, frame = self.camera.read()
                if not ret or frame is None:
                    continue

                display_frame = frame.copy()

                # Draw points and line
                if self.p1:
                    cv2.circle(display_frame, self.p1.to_tuple(), 6, (255, 0, 0), -1)
                    cv2.putText(display_frame, f"P1: {self.p1.to_tuple()}", (int(self.p1.x) + 10, int(self.p1.y) - 10),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 0, 0), 1)

                if self.p2:
                    cv2.circle(display_frame, self.p2.to_tuple(), 6, (0, 0, 255), -1)
                    cv2.putText(display_frame, f"P2: {self.p2.to_tuple()}", (int(self.p2.x) + 10, int(self.p2.y) - 10),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 0, 255), 1)

                if self.p1 and self.p2:
                    cv2.line(display_frame, self.p1.to_tuple(), self.p2.to_tuple(), (0, 255, 0), 2)
                    mid_x = int((self.p1.x + self.p2.x) / 2)
                    mid_y = int((self.p1.y + self.p2.y) / 2)
                    cv2.putText(display_frame, "COUNTING LINE", (mid_x - 50, mid_y - 10),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)

                # Instruction overlay
                status_msg = "Click P1" if self.click_stage == 0 else ("Click P2" if self.click_stage == 1 else "Line defined. Press 's' to save")
                cv2.putText(display_frame, f"Status: {status_msg} | 's': Save | 'r': Reset | 'q': Exit",
                            (20, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2)

                cv2.imshow(self.window_name, display_frame)
                key = cv2.waitKey(20) & 0xFF

                if key in (ord('q'), 27):
                    break
                elif key == ord('r'):
                    self.p1 = None
                    self.p2 = None
                    self.click_stage = 0
                    print("[*] Points reset.")
                elif key == ord('s'):
                    if self.p1 and self.p2:
                        roi_line = ROILine(p1=self.p1, p2=self.p2)
                        save_roi_to_yaml(self.config_path, roi_line)
                        print(f"[+] Successfully saved ROI line coordinates to {self.config_path}!")
                    else:
                        print("[-] Please define both P1 and P2 before saving.")

        finally:
            self.camera.release()
            cv2.destroyAllWindows()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Calibrate ROI line for PasaHero CV Module")
    parser.add_argument("--config", default="config.yaml", help="Path to config.yaml")
    args = parser.parse_args()
    calibrator = ROICalibrator(config_path=args.config)
    calibrator.run()
