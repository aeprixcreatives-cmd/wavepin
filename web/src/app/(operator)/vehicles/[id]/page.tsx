"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Bus, Camera, MapPin, Gauge, Users, Route } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { VehicleMap } from "@/components/maps/vehicle-map";
import { useWavepinStore } from "@/stores/demoStore";

export default function VehicleDetailPage({ params }: { params: { id: string } }) {
  const vehicles = useWavepinStore((s) => s.vehicles);
  const routes = useWavepinStore((s) => s.routes);
  const trips = useWavepinStore((s) => s.trips);

  const vehicle = vehicles.find((v) => v.id === params.id) || vehicles[0];
  const route = routes.find((r) => r.id === vehicle.routeId);
  const vehicleTrips = trips.filter((t) => t.vehicleId === vehicle.id);
  const activeTrip = vehicleTrips.find((t) => t.status === "IN_PROGRESS");
  const occupancy = activeTrip
    ? Math.max(0, activeTrip.totalBoarded - activeTrip.totalAlighted)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/vehicles"
            className="p-2 border rounded-lg hover:bg-muted transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{vehicle.plateNumber}</h1>
              <Badge variant={vehicle.status === "ONLINE" ? "default" : "secondary"}>
                {vehicle.status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {vehicle.model} • {route?.name || "Unassigned"}
            </p>
          </div>
        </div>
      </div>

      {/* Telemetry Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Gauge className="w-3.5 h-3.5 text-emerald-500" /> Current Speed
          </div>
          <div className="text-2xl font-bold">{vehicle.speed} km/h</div>
        </div>
        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-sky-500" /> Live Occupancy
          </div>
          <div className="text-2xl font-bold">
            {occupancy} / {vehicle.capacity} pax
          </div>
        </div>
        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5 text-emerald-500" /> Edge CV Unit
          </div>
          <div className="text-2xl font-bold">{vehicle.cvStatus}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Simulated Overhead YOLOv8 Door View */}
        <div className="p-5 rounded-xl border bg-card space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-500" /> Overhead Door CV Preview
            </h2>
            <span className="text-[11px] font-mono text-emerald-500">YOLOv8 + ByteTrack • 24 FPS</span>
          </div>
          <div className="aspect-video bg-zinc-950 rounded-lg border border-zinc-800 relative overflow-hidden flex items-center justify-center">
            <svg viewBox="0 0 400 220" className="w-full h-full">
              <rect width="400" height="220" fill="#09090B" />
              {/* Door frame */}
              <rect x="60" y="20" width="280" height="180" rx="6" fill="#18181B" stroke="#27272A" strokeWidth="2" />
              {/* ROI Line */}
              <line x1="70" y1="115" x2="330" y2="115" stroke="#10B981" strokeWidth="2.5" strokeDasharray="6 4" />
              <text x="76" y="108" fill="#10B981" fontSize="10" fontWeight="bold">ROI THRESHOLD (IN ↓ / OUT ↑)</text>
              {/* Simulated Bounding Boxes */}
              <rect x="135" y="58" width="52" height="72" fill="none" stroke="#38BDF8" strokeWidth="2" rx="4" />
              <rect x="135" y="42" width="76" height="16" fill="#38BDF8" rx="2" />
              <text x="139" y="54" fill="#09090B" fontSize="9" fontWeight="bold">ID#104 0.94</text>
              <circle cx="161" cy="94" r="4" fill="#38BDF8" />

              <rect x="225" y="120" width="56" height="68" fill="none" stroke="#10B981" strokeWidth="2" rx="4" />
              <rect x="225" y="104" width="84" height="16" fill="#10B981" rx="2" />
              <text x="229" y="116" fill="#09090B" fontSize="9" fontWeight="bold">BOARDED #105</text>
              <circle cx="253" cy="154" r="4" fill="#10B981" />
            </svg>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>CV Boarded (Active Trip): {activeTrip?.cvBoarded ?? 0}</span>
            <span>Manual Boarded: {activeTrip?.totalBoarded ?? 0}</span>
          </div>
        </div>

        {/* Live GPS Map centered on this vehicle */}
        <div className="p-5 rounded-xl border bg-card space-y-3">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-500" /> Live Vehicle Location
          </h2>
          <div className="h-[260px] rounded-lg overflow-hidden border">
            <VehicleMap selectedVehicleId={vehicle.id} height="100%" />
          </div>
          <div className="text-xs text-muted-foreground flex justify-between">
            <span>
              Coordinates: {vehicle.lat.toFixed(5)}, {vehicle.lng.toFixed(5)}
            </span>
            <span>Odometer: {vehicle.odometerKm.toLocaleString()} km</span>
          </div>
        </div>
      </div>

      {/* Recent Trips for this Vehicle */}
      <div className="p-5 rounded-xl border bg-card space-y-3">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <Route className="w-4 h-4 text-primary" /> Assigned Trips
        </h2>
        <div className="divide-y text-sm">
          {vehicleTrips.map((t) => (
            <Link
              key={t.id}
              href={`/trips/${t.id}`}
              className="py-3 flex items-center justify-between hover:bg-muted/40 px-2 rounded transition"
            >
              <div>
                <div className="font-semibold font-mono text-primary">{t.id.toUpperCase()}</div>
                <div className="text-xs text-muted-foreground">
                  Manual: {t.totalBoarded} • CV: {t.cvBoarded}
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold">₱{t.revenueCollected.toLocaleString()}</div>
                <Badge variant={t.status === "IN_PROGRESS" ? "default" : "secondary"} className="text-[10px]">
                  {t.status}
                </Badge>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
