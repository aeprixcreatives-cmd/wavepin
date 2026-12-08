"use client";

import React from "react";
import { VehicleMap } from "@/components/maps/vehicle-map";
import { Badge } from "@/components/ui/badge";
import { useWavepinStore } from "@/stores/demoStore";

export default function LiveMapPage() {
  const vehicles = useWavepinStore((s) => s.vehicles);
  const routes = useWavepinStore((s) => s.routes);

  const onlineCount = vehicles.filter((v) => v.status === "ONLINE").length;
  const idleCount = vehicles.filter((v) => v.status === "IDLE").length;
  const offlineCount = vehicles.filter((v) => v.status === "OFFLINE").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live Fleet Map</h1>
          <p className="text-sm text-muted-foreground">
            Real-time GPS tracking across {routes.length} active Metro Manila corridors (OpenStreetMap • Google Maps adapter ready)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
            {onlineCount} Online
          </Badge>
          <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
            {idleCount} Idle
          </Badge>
          <Badge variant="outline" className="bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30">
            {offlineCount} Offline
          </Badge>
        </div>
      </div>

      <div className="h-[calc(100vh-220px)] min-h-[460px] w-full rounded-xl border bg-card shadow-sm overflow-hidden relative">
        <VehicleMap showControls height="100%" />
      </div>
    </div>
  );
}
