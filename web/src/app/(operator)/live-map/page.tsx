import type { Metadata } from "next";
import { VehicleMap } from "@/components/maps/vehicle-map";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Live Fleet Map",
  description: "Real-time GPS tracking and passenger occupancy map",
};

export default function LiveMapPage() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live Fleet Map</h1>
          <p className="text-sm text-muted-foreground">
            Track active vehicles, route coverage, and instant passenger loads
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
            18 Online
          </Badge>
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
            2 Idle
          </Badge>
          <Badge variant="outline" className="bg-rose-50 text-rose-700 border-rose-200">
            4 Disconnected
          </Badge>
        </div>
      </div>

      <div className="h-[calc(100vh-220px)] w-full rounded-xl border bg-card shadow-sm overflow-hidden relative">
        <VehicleMap showControls height="100%" />
      </div>
    </div>
  );
}
