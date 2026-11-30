"use client";

import React, { useEffect, useState } from "react";
import { VehicleMarker } from "./vehicle-marker";
import { RoutePolyline } from "./route-polyline";

interface VehicleMapProps {
  height?: string | number;
  showControls?: boolean;
  selectedVehicleId?: string;
  className?: string;
}

export function VehicleMap({
  height = "100%",
  showControls = false,
  selectedVehicleId,
  className,
}: VehicleMapProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Placeholder coordinates for Metro Manila / Cubao - Antipolo route
  const mockVehicles = [
    { id: "v-01", plateNumber: "NDB-1024", lat: 14.6205, lng: 121.0532, occupancy: 24, capacity: 30, route: "Cubao - Antipolo" },
    { id: "v-02", plateNumber: "ABC-5678", lat: 14.5855, lng: 121.0612, occupancy: 18, capacity: 26, route: "EDSA Carousel" },
    { id: "v-03", plateNumber: "NCR-3421", lat: 14.6310, lng: 121.1120, occupancy: 27, capacity: 28, route: "Cubao - Antipolo" },
  ];

  const mockWaypoints: [number, number][] = [
    [14.6205, 121.0532],
    [14.6280, 121.0740],
    [14.6260, 121.1000],
    [14.6230, 121.1250],
    [14.5870, 121.1760],
  ];

  if (!mounted) {
    return (
      <div
        className="w-full flex items-center justify-center bg-slate-100 dark:bg-slate-900 text-muted-foreground text-sm"
        style={{ height }}
      >
        Loading live map telemetry...
      </div>
    );
  }

  return (
    <div
      className={`relative w-full overflow-hidden bg-slate-950 text-white rounded-lg ${className ?? ""}`}
      style={{ height }}
    >
      {/* Map visual canvas placeholder / simulated reactive map */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />

      {/* Route vector representation */}
      <RoutePolyline waypoints={mockWaypoints} routeName="Route 4: Cubao - Antipolo" />

      {/* Vehicles overlay */}
      <div className="relative z-10 w-full h-full p-4 flex flex-col justify-between pointer-events-none">
        {showControls && (
          <div className="flex justify-between items-start pointer-events-auto">
            <div className="bg-background/90 text-foreground backdrop-blur px-3 py-1.5 rounded-lg border text-xs shadow-md">
              <span className="font-semibold">Metro Manila Transit Grid</span> • Active Telemetry (3 Vehicles)
            </div>
            <div className="flex gap-2">
              <button className="px-2.5 py-1 bg-background text-foreground text-xs rounded border shadow-sm hover:bg-muted">
                Zoom +
              </button>
              <button className="px-2.5 py-1 bg-background text-foreground text-xs rounded border shadow-sm hover:bg-muted">
                Zoom -
              </button>
            </div>
          </div>
        )}

        {/* Vehicle markers container */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pointer-events-auto mt-auto">
          {mockVehicles.map((vehicle) => (
            <VehicleMarker key={vehicle.id} vehicle={vehicle} />
          ))}
        </div>
      </div>
    </div>
  );
}
