"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Search, Route, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useWavepinStore } from "@/stores/demoStore";

export default function TripsPage() {
  const trips = useWavepinStore((s) => s.trips);
  const vehicles = useWavepinStore((s) => s.vehicles);
  const routes = useWavepinStore((s) => s.routes);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "IN_PROGRESS" | "COMPLETED">("ALL");

  const filtered = trips.filter((t) => {
    const v = vehicles.find((veh) => veh.id === t.vehicleId);
    const r = routes.find((rt) => rt.id === t.routeId);
    const matchesSearch =
      !search.trim() ||
      t.id.toLowerCase().includes(search.toLowerCase()) ||
      (v?.plateNumber.toLowerCase().includes(search.toLowerCase()) ?? false) ||
      (r?.name.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Trips & Audits</h1>
        <p className="text-sm text-muted-foreground">
          Inspect live and completed trips with manual vs computer-vision passenger reconciliation
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            placeholder="Search trip ID, plate, or route..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="inline-flex rounded-lg border bg-card p-1 text-xs">
          {(["ALL", "IN_PROGRESS", "COMPLETED"] as const).map((st) => (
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
              {st === "ALL" ? "All" : st === "IN_PROGRESS" ? "Active" : "Completed"}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-xs text-muted-foreground uppercase">
            <tr>
              <th className="text-left p-3.5">Trip</th>
              <th className="text-left p-3.5">Vehicle</th>
              <th className="text-left p-3.5">Route</th>
              <th className="text-right p-3.5">Manual / CV</th>
              <th className="text-right p-3.5">Revenue</th>
              <th className="text-center p-3.5">Status</th>
              <th className="text-right p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((t) => {
              const v = vehicles.find((veh) => veh.id === t.vehicleId);
              const r = routes.find((rt) => rt.id === t.routeId);
              const diff = t.cvBoarded - t.totalBoarded;

              return (
                <tr key={t.id} className="hover:bg-muted/30 transition">
                  <td className="p-3.5 font-mono font-semibold text-primary">
                    {t.id.toUpperCase()}
                  </td>
                  <td className="p-3.5 font-medium">{v?.plateNumber || "—"}</td>
                  <td className="p-3.5 text-muted-foreground">{r?.code || "—"}</td>
                  <td className="p-3.5 text-right">
                    <span className="font-semibold">{t.totalBoarded}</span> /{" "}
                    <span className="text-emerald-600 font-semibold">{t.cvBoarded}</span>
                    {diff !== 0 && (
                      <span className="ml-1.5 text-[11px] text-amber-600 font-semibold">
                        ({diff > 0 ? `+${diff}` : diff})
                      </span>
                    )}
                  </td>
                  <td className="p-3.5 text-right font-semibold">
                    ₱{t.revenueCollected.toLocaleString()}
                  </td>
                  <td className="p-3.5 text-center">
                    <Badge variant={t.status === "IN_PROGRESS" ? "default" : "secondary"}>
                      {t.status === "IN_PROGRESS" ? "Active" : "Completed"}
                    </Badge>
                  </td>
                  <td className="p-3.5 text-right">
                    <Link
                      href={`/trips/${t.id}`}
                      className="inline-flex items-center text-xs font-semibold text-primary hover:underline"
                    >
                      Inspect <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
