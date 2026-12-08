"use client";

import React, { useState } from "react";
import { Route, Plus, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useWavepinStore } from "@/stores/demoStore";

export default function RoutesPage() {
  const routes = useWavepinStore((s) => s.routes);
  const addRoute = useWavepinStore((s) => s.addRoute);
  const [showAdd, setShowAdd] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [distanceKm, setDistanceKm] = useState("14.0");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return;
    addRoute({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      origin: origin.trim() || "Origin Terminal",
      destination: destination.trim() || "Destination Terminal",
      distanceKm: Number(distanceKm) || 12,
      isActive: true,
      stops: [
        { name: origin.trim() || "Origin", lat: 14.64, lng: 121.03, seq: 1 },
        { name: destination.trim() || "Destination", lat: 14.59, lng: 121.00, seq: 2 },
      ],
    });
    setCode("");
    setName("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transit Routes & Checkpoints</h1>
          <p className="text-sm text-muted-foreground">
            Corridors, LTFRB distances, and GPS waypoint sequences drawn on the Fleet Map
          </p>
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)}>
          <Plus className="w-4 h-4 mr-1.5" /> Add Route
        </Button>
      </div>

      <div className="space-y-4">
        {routes.map((r) => (
          <div key={r.id} className="p-5 rounded-xl border bg-card space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Route className="w-5 h-5 text-emerald-500" />
                <div>
                  <div className="font-bold text-base">
                    {r.code} — {r.name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {r.origin} → {r.destination} ({r.distanceKm} km)
                  </div>
                </div>
              </div>
              <Badge>{r.stops.length} GPS Stops</Badge>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {r.stops.map((s) => (
                <span
                  key={s.seq}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-muted text-xs"
                >
                  <MapPin className="w-3 h-3 text-emerald-500" />
                  {s.seq}. {s.name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-[100] !mt-0 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="w-full max-w-md bg-card border rounded-xl p-6 space-y-3 shadow-xl">
            <h2 className="text-lg font-bold">Add Transit Route</h2>
            <Input required placeholder="Route Code (e.g. R04-CUBAO)" value={code} onChange={(e) => setCode(e.target.value)} />
            <Input required placeholder="Route Name" value={name} onChange={(e) => setName(e.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <Input placeholder="Origin" value={origin} onChange={(e) => setOrigin(e.target.value)} />
              <Input placeholder="Destination" value={destination} onChange={(e) => setDestination(e.target.value)} />
            </div>
            <Input type="number" step="0.5" placeholder="Distance (km)" value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" size="sm">Create Route</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
