import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Bus, Camera, MapPin, Gauge } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Vehicle Details",
  description: "Vehicle telemetry, camera stream, and trip inspection",
};

export default function VehicleDetailPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/vehicles">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Fleet
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vehicle #{params.id}</h1>
          <p className="text-sm text-muted-foreground">Plate: NDB-1024 • Route 4: Cubao - Antipolo</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 border rounded-xl bg-card space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Bus className="w-4 h-4 text-primary" /> Vehicle Telemetry
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Status</span>
              <Badge variant="default">In Transit</Badge>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Speed</span>
              <span className="font-semibold">34 km/h</span>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Current Trip</span>
              <span className="font-mono text-primary">TRIP-801</span>
            </div>
            <div className="flex justify-between py-1 border-b">
              <span className="text-muted-foreground">Driver</span>
              <span>Juan Dela Cruz</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-muted-foreground">Conductor</span>
              <span>Pedro Santos</span>
            </div>
          </div>
        </div>

        <div className="p-5 border rounded-xl bg-card space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Gauge className="w-4 h-4 text-primary" /> Passenger Occupancy
          </h2>
          <div className="text-center py-4">
            <div className="text-4xl font-extrabold text-primary">24 / 30</div>
            <p className="text-xs text-muted-foreground mt-1">80% Load Capacity</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center text-xs">
            <div className="p-2 rounded bg-muted">
              <span className="block text-muted-foreground">Manual Boarded</span>
              <span className="font-semibold text-sm">38</span>
            </div>
            <div className="flex flex-col justify-center p-2 rounded bg-muted">
              <span className="text-muted-foreground">CV Boarded</span>
              <span className="font-semibold text-sm">39</span>
            </div>
          </div>
        </div>

        <div className="p-5 border rounded-xl bg-card space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Camera className="w-4 h-4 text-primary" /> CV Optical Stream
          </h2>
          <div className="h-36 rounded-lg bg-slate-900 flex flex-col items-center justify-center text-slate-400 text-xs">
            <Camera className="w-8 h-8 mb-2 opacity-50" />
            <span>YOLOv8 Doorway Stream (30 FPS)</span>
            <span className="text-emerald-400 font-mono mt-1">● LIVE STREAMING</span>
          </div>
        </div>
      </div>

      <div className="p-5 border rounded-xl bg-card space-y-4">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" /> Live GPS Position
        </h2>
        <div className="h-64 rounded-lg bg-muted flex items-center justify-center text-muted-foreground text-sm">
          Map telemetry view for vehicle {params.id}
        </div>
      </div>
    </div>
  );
}
