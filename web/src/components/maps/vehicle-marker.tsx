"use client";

import React from "react";
import { Bus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface VehicleMarkerData {
  id: string;
  plateNumber: string;
  lat: number;
  lng: number;
  occupancy: number;
  capacity: number;
  route: string;
  status?: "ONLINE" | "IDLE" | "OFFLINE";
  speed?: number;
}

interface VehicleMarkerProps {
  vehicle: VehicleMarkerData;
  selected?: boolean;
  onClick?: (vehicle: VehicleMarkerData) => void;
}

export function VehicleMarker({ vehicle, selected, onClick }: VehicleMarkerProps) {
  const isOverloaded = vehicle.occupancy > vehicle.capacity;
  const isNearCapacity = vehicle.capacity > 0 && vehicle.occupancy / vehicle.capacity >= 0.85;
  const statusLabel =
    vehicle.status === "OFFLINE"
      ? "Offline"
      : vehicle.status === "IDLE"
      ? "Idle at Terminal"
      : "In Transit";
  const statusColor =
    vehicle.status === "OFFLINE"
      ? "text-rose-500"
      : vehicle.status === "IDLE"
      ? "text-amber-500"
      : "text-emerald-600 dark:text-emerald-400";

  return (
    <div
      onClick={() => onClick?.(vehicle)}
      className={`p-3 bg-background/95 backdrop-blur rounded-lg border text-foreground shadow hover:ring-2 hover:ring-primary transition cursor-pointer ${
        selected ? "ring-2 ring-primary" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className={`p-1.5 rounded-md ${
              isOverloaded
                ? "bg-rose-500/15 text-rose-600"
                : isNearCapacity
                ? "bg-amber-500/15 text-amber-600"
                : "bg-emerald-500/15 text-emerald-600"
            }`}
          >
            <Bus className="w-4 h-4" />
          </div>
          <div>
            <div className="font-semibold text-xs">{vehicle.plateNumber}</div>
            <div className="text-[10px] text-muted-foreground line-clamp-1">{vehicle.route}</div>
          </div>
        </div>
        <Badge
          variant={isOverloaded ? "destructive" : "secondary"}
          className="text-[10px] px-1.5 shrink-0"
        >
          <Users className="w-3 h-3 mr-1" />
          {vehicle.occupancy}/{vehicle.capacity}
        </Badge>
      </div>
      <div className="mt-2 text-[10px] text-muted-foreground flex justify-between">
        <span>
          {vehicle.lat.toFixed(4)}, {vehicle.lng.toFixed(4)}
        </span>
        <span className={`${statusColor} font-semibold`}>● {statusLabel}</span>
      </div>
    </div>
  );
}
