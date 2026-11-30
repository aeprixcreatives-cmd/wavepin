"use client";

import { useState, useEffect } from "react";
import { useSocket } from "./useSocket";

export interface PassengerUpdateEvent {
  tripId: string;
  vehicleId: string;
  type: "board" | "alight";
  source: "manual" | "cv";
  count: number;
  currentOccupancy: number;
  timestamp: string;
}

export function usePassengerCount(tripId?: string) {
  const { socket, isConnected } = useSocket();
  const [occupancy, setOccupancy] = useState<number>(0);
  const [lastEvent, setLastEvent] = useState<PassengerUpdateEvent | null>(null);

  useEffect(() => {
    if (!socket) return;

    const handlePassengerUpdate = (event: PassengerUpdateEvent) => {
      if (!tripId || event.tripId === tripId) {
        setOccupancy(event.currentOccupancy);
        setLastEvent(event);
      }
    };

    socket.on("passenger:update", handlePassengerUpdate);

    return () => {
      socket.off("passenger:update", handlePassengerUpdate);
    };
  }, [socket, tripId]);

  return {
    occupancy,
    lastEvent,
    isConnected,
  };
}
