"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bus, Search, Plus, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useWavepinStore } from "@/stores/demoStore";

export default function VehiclesPage() {
  const vehicles = useWavepinStore((s) => s.vehicles);
  const routes = useWavepinStore((s) => s.routes);
  const trips = useWavepinStore((s) => s.trips);
  const addVehicle = useWavepinStore((s) => s.addVehicle);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ONLINE" | "IDLE" | "OFFLINE">("ALL");
  const [showModal, setShowModal] = useState(false);
  const [plate, setPlate] = useState("");
  const [model, setModel] = useState("Hino Modern PUV Class 2");
  const [capacity, setCapacity] = useState("23");
  const [routeId, setRouteId] = useState("r1");

  const filtered = vehicles.filter((v) => {
    const route = routes.find((r) => r.id === v.routeId);
    const matchSearch =
      !search.trim() ||
      v.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
      v.model.toLowerCase().includes(search.toLowerCase()) ||
      (route?.name.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchStatus = statusFilter === "ALL" || v.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim()) return;
    const route = routes.find((r) => r.id === routeId) || routes[0];
    const startStop = route?.stops[0] || { lat: 14.6538, lng: 121.0532 };
    addVehicle({
      plateNumber: plate.trim().toUpperCase(),
      model: model.trim() || "Modern PUV",
      type: "MODERN_JEEPNEY",
      capacity: Math.max(10, Number(capacity) || 23),
      routeId: route?.id || "r1",
      assignedDriverId: "u-drv1",
      status: "ONLINE",
      cvStatus: "ONLINE",
      lat: startStop.lat,
      lng: startStop.lng,
      speed: 22,
      heading: 180,
      odometerKm: 12500,
      nextPmsKm: 15000,
      isActive: true,
    });
    setPlate("");
    setShowModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fleet Vehicles</h1>
          <p className="text-sm text-muted-foreground">
            Manage registered PUVs, live passenger occupancy, and onboard CV camera modules
          </p>
        </div>
        <Button size="sm" onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4 mr-1.5" /> Register Vehicle
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            placeholder="Search plate number, model, or route..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="inline-flex rounded-lg border bg-card p-1 text-xs">
          {(["ALL", "ONLINE", "IDLE", "OFFLINE"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                statusFilter === st
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((v) => {
          const route = routes.find((r) => r.id === v.routeId);
          const activeTrip = trips.find(
            (t) => t.vehicleId === v.id && t.status === "IN_PROGRESS"
          );
          const occupancy = activeTrip
            ? Math.max(0, activeTrip.totalBoarded - activeTrip.totalAlighted)
            : 0;
          const pct = v.capacity > 0 ? Math.min(100, Math.round((occupancy / v.capacity) * 100)) : 0;
          const isOverload = occupancy > v.capacity;

          return (
            <Link
              key={v.id}
              href={`/vehicles/${v.id}`}
              className="p-4 rounded-xl border bg-card hover:border-emerald-500/60 transition shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Bus className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-base">{v.plateNumber}</div>
                    <div className="text-xs text-muted-foreground">{v.model}</div>
                  </div>
                </div>
                <Badge
                  variant={
                    v.status === "ONLINE"
                      ? "default"
                      : v.status === "IDLE"
                      ? "secondary"
                      : "destructive"
                  }
                  className="text-[10px]"
                >
                  {v.status}
                </Badge>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Route</span>
                  <span className="font-medium text-right">{route?.code || "Unassigned"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">CV Camera</span>
                  <span
                    className={`font-semibold ${
                      v.cvStatus === "ONLINE"
                        ? "text-emerald-600"
                        : v.cvStatus === "DEGRADED"
                        ? "text-amber-500"
                        : "text-rose-500"
                    }`}
                  >
                    ● {v.cvStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Occupancy</span>
                  <span className={`font-bold ${isOverload ? "text-rose-600" : ""}`}>
                    {occupancy} / {v.capacity} pax {isOverload ? "(OVERLOAD)" : ""}
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-2 overflow-hidden mt-1">
                  <div
                    className={`h-full transition-all ${
                      isOverload
                        ? "bg-rose-600"
                        : pct >= 85
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Register Vehicle Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] !mt-0 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleRegister}
            className="w-full max-w-md bg-card border rounded-xl p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Register New Vehicle</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Close
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <label className="text-xs font-medium block mb-1">Plate Number</label>
                <Input
                  required
                  placeholder="e.g., WVP-2026"
                  value={plate}
                  onChange={(e) => setPlate(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-medium block mb-1">Vehicle Model</label>
                <Input value={model} onChange={(e) => setModel(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium block mb-1">Capacity</label>
                  <Input
                    type="number"
                    min={10}
                    max={80}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium block mb-1">Assigned Route</label>
                  <select
                    value={routeId}
                    onChange={(e) => setRouteId(e.target.value)}
                    className="w-full h-9 px-2 border rounded-md bg-background text-sm"
                  >
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                <CheckCircle2 className="w-4 h-4 mr-1" /> Save Vehicle
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
