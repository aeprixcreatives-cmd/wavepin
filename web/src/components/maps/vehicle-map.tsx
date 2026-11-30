"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { VehicleMarker, VehicleMarkerData } from "./vehicle-marker";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

const LeafletMapInner = dynamic(() => import("./leaflet-map-inner"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-900 text-muted-foreground text-sm">
      Loading OpenStreetMap telemetry...
    </div>
  ),
});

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
  const [vehicles, setVehicles] = useState<VehicleMarkerData[]>([]);

  useEffect(() => {
    const subscribedVehicles = new Set<string>();
    const subscribedTrips = new Set<string>();
    const socket = getSocket();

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
          if (v?.id && !subscribedVehicles.has(v.id)) {
            subscribedVehicles.add(v.id);
            socket.emit("subscribe:vehicle", v.id);
          }
          if (activeTrip?.id && !subscribedTrips.has(activeTrip.id)) {
            subscribedTrips.add(activeTrip.id);
            socket.emit("subscribe:trip", activeTrip.id);
          }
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
        setVehicles(
          selectedVehicleId
            ? mapped.filter((v) => v.id === selectedVehicleId)
            : mapped
        );
      } catch {
        setVehicles([]);
      }
    };

    fetchVehicles();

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
    const handleTripChange = () => fetchVehicles();

    socket.on("vehicle:location", handleLocation);
    socket.on("passenger:update", handlePassenger);
    socket.on("trip:started", handleTripChange);
    socket.on("trip:ended", handleTripChange);

    return () => {
      socket.off("vehicle:location", handleLocation);
      socket.off("passenger:update", handlePassenger);
      socket.off("trip:started", handleTripChange);
      socket.off("trip:ended", handleTripChange);
      subscribedVehicles.forEach((id) => socket.emit("unsubscribe:vehicle", id));
      subscribedTrips.forEach((id) => socket.emit("unsubscribe:trip", id));
    };
  }, [selectedVehicleId]);

  const waypoints: [number, number][] = [
    [14.6538, 121.0532],
    [14.6429, 121.0384],
    [14.6191, 121.0016],
    [14.6083, 120.9897],
    [14.5988, 120.9837],
  ];

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border ${className ?? ""}`}
      style={{ height }}
    >
      <LeafletMapInner vehicles={vehicles} waypoints={waypoints} />

      {showControls && (
        <div className="pointer-events-none absolute top-3 right-3 z-[400] flex flex-col gap-2 max-w-xs">
          <div className="pointer-events-auto bg-background/95 text-foreground backdrop-blur px-3 py-1.5 rounded-lg border text-xs shadow-md">
            <span className="font-semibold">Live OpenStreetMap Fleet</span> • {vehicles.length} Vehicle(s)
          </div>
          <div className="pointer-events-auto space-y-2 max-h-60 overflow-y-auto">
            {vehicles.map((vehicle) => (
              <VehicleMarker key={vehicle.id} vehicle={vehicle} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
