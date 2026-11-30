"use client";

import { useState, useEffect } from "react";
import { useSocket } from "./useSocket";
import type { VehicleLocationUpdate } from "@/types/vehicle";

export function useVehicleLocation(vehicleId?: string) {
  const { socket, isConnected } = useSocket();
  const [locations, setLocations] = useState<Record<string, VehicleLocationUpdate>>({});

  useEffect(() => {
    if (!socket) return;

    const handleLocation = (data: VehicleLocationUpdate) => {
      setLocations((prev) => ({
        ...prev,
        [data.vehicleId]: data,
      }));
    };

    socket.on("vehicle:location", handleLocation);

    return () => {
      socket.off("vehicle:location", handleLocation);
    };
  }, [socket]);

  return {
    location: vehicleId ? locations[vehicleId] ?? null : null,
    allLocations: locations,
    isConnected,
  };
}
