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
}

interface VehicleMarkerProps {
  vehicle: VehicleMarkerData;
  onClick?: (vehicle: VehicleMarkerData) => void;
}

export function VehicleMarker({ vehicle, onClick }: VehicleMarkerProps) {
  const isNearCapacity = vehicle.occupancy / vehicle.capacity >= 0.85;

  return (
    <div
      onClick={() => onClick?.(vehicle)}
      className="p-3 bg-background/90 backdrop-blur rounded-lg border text-foreground shadow hover:ring-2 hover:ring-primary transition cursor-pointer"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-md ${isNearCapacity ? "bg-rose-100 text-rose-600" : "bg-primary/10 text-primary"}`}>
            <Bus className="w-4 h-4" />
          </div>
          <div>
            <div className="font-semibold text-xs">{vehicle.plateNumber}</div>
            <div className="text-[10px] text-muted-foreground">{vehicle.route}</div>
          </div>
        </div>
        <Badge variant={isNearCapacity ? "destructive" : "secondary"} className="text-[10px] px-1.5">
          <Users className="w-3 h-3 mr-1" />
          {vehicle.occupancy}/{vehicle.capacity}
        </Badge>
      </div>
      <div className="mt-2 text-[10px] text-muted-foreground flex justify-between">
        <span>GPS: {vehicle.lat.toFixed(4)}, {vehicle.lng.toFixed(4)}</span>
        <span className="text-emerald-600 font-semibold">● In Transit</span>
      </div>
    </div>
  );
}
