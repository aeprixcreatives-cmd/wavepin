"use client";

import React from "react";
import { Bus, Camera } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWavepinStore } from "@/stores/demoStore";

export default function FleetConfigPage() {
  const vehicles = useWavepinStore((s) => s.vehicles);
  const routes = useWavepinStore((s) => s.routes);
  const toggleVehicleActive = useWavepinStore((s) => s.toggleVehicleActive);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Fleet & Edge CV Sensors</h1>
        <p className="text-sm text-muted-foreground">
          Configure registered units, seating capacities, and paired YOLOv8 doorway cameras
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vehicles.map((v) => {
          const route = routes.find((r) => r.id === v.routeId);
          return (
            <div key={v.id} className="p-5 rounded-xl border bg-card space-y-3 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600">
                    <Bus className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold">{v.plateNumber}</div>
                    <div className="text-xs text-muted-foreground">{v.model}</div>
                  </div>
                </div>
                <Badge variant={v.isActive ? "default" : "secondary"}>
                  {v.isActive ? "Active Service" : "Disabled"}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs bg-muted/40 p-3 rounded-lg">
                <div>Route: <strong>{route?.code}</strong></div>
                <div>Capacity: <strong>{v.capacity} pax</strong></div>
                <div className="flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5 text-emerald-500" />
                  CV Status: <strong>{v.cvStatus}</strong>
                </div>
                <div>Odometer: <strong>{v.odometerKm.toLocaleString()} km</strong></div>
              </div>

              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleVehicleActive(v.id)}
                >
                  {v.isActive ? "Deactivate Unit" : "Activate Unit"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
