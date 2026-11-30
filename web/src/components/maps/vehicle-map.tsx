"use client";

import React, { useEffect, useState } from "react";
import { VehicleMarker, VehicleMarkerData } from "./vehicle-marker";
import { RoutePolyline } from "./route-polyline";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

interface VehicleMapProps {
  height?: string | number;
  showControls?: boolean;
  selectedVehicleId?: string;
  className?: string;
}

export function VehicleMap({
  height = "100%",
  showControls = false,
  className,
}: VehicleMapProps) {
  const [mounted, setMounted] = useState(false);
  const [vehicles, setVehicles] = useState<VehicleMarkerData[]>([]);

  useEffect(() => {
    setMounted(true);

    const fetchVehicles = async () => {
      try {
        const [vehiclesRes, tripsRes] = await Promise.all([
          api.get("/vehicles"),
          api.get("/trips/active").catch(() => ({ data: { data: { trips: [] } } })),
        ]);
        const rawVehicles = vehiclesRes.data?.data || [];
        const activeTrips = tripsRes.data?.data?.trips || [];

        const mapped: VehicleMarkerData[] = rawVehicles.map((v: any) => {
          const activeTrip = activeTrips.find((t: any) => t.vehicleId === v.id);
          return {
            id: v.id,
            plateNumber: v.plateNumber,
            lat: v.currentLat ?? 14.6205,
            lng: v.currentLng ?? 121.0532,
            occupancy: activeTrip
              ? Math.max(0, (activeTrip.totalBoarded || 0) - (activeTrip.totalAlighted || 0))
              : 0,
            capacity: v.capacity || 30,
            route: activeTrip?.route?.name || v.type || "Idle",
          };
        });
        setVehicles(mapped);

        const socket = getSocket();
        mapped.forEach((v) => socket.emit("subscribe:vehicle", v.id));
      } catch {
        // Fallback if unauthenticated
        setVehicles([]);
      }
    };

    fetchVehicles();

    const socket = getSocket();
    const handleLocation = (payload: any) => {
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === payload.vehicleId
            ? { ...v, lat: payload.latitude ?? v.lat, lng: payload.longitude ?? v.lng }
            : v
        )
      );
    };
    const handlePassenger = (payload: any) => {
      setVehicles((prev) =>
        prev.map((v) =>
          v.id === payload.vehicleId
            ? { ...v, occupancy: payload.currentCount ?? v.occupancy }
            : v
        )
      );
    };

    socket.on("vehicle:location", handleLocation);
    socket.on("passenger:update", handlePassenger);

    return () => {
      socket.off("vehicle:location", handleLocation);
      socket.off("passenger:update", handlePassenger);
    };
  }, []);

  const waypoints: [number, number][] = [
    [14.6538, 121.0532],
    [14.6429, 121.0384],
    [14.6191, 121.0016],
    [14.6083, 120.9897],
    [14.5988, 120.9837],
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
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />

      <RoutePolyline waypoints={waypoints} routeName="Metro Manila Fleet Grid" />

      <div className="relative z-10 w-full h-full p-4 flex flex-col justify-between pointer-events-none">
        {showControls && (
          <div className="flex justify-between items-start pointer-events-auto">
            <div className="bg-background/90 text-foreground backdrop-blur px-3 py-1.5 rounded-lg border text-xs shadow-md">
              <span className="font-semibold">Metro Manila Transit Grid</span> • Active Telemetry ({vehicles.length} Vehicles)
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pointer-events-auto mt-auto">
          {vehicles.map((vehicle) => (
            <VehicleMarker key={vehicle.id} vehicle={vehicle} />
          ))}
        </div>
      </div>
    </div>
  );
}
