"use client";

import React from "react";

interface RoutePolylineProps {
  waypoints: [number, number][];
  routeName?: string;
}

export function RoutePolyline({ waypoints, routeName }: RoutePolylineProps) {
  return (
    <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none">
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M 50 180 Q 250 80, 450 160 T 800 200"
          fill="none"
          stroke="#3b82f6"
          strokeWidth="4"
          strokeDasharray="6,6"
        />
      </svg>
    </div>
  );
}
