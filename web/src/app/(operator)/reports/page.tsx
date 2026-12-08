"use client";

import React, { useState } from "react";
import { Download, Printer, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWavepinStore } from "@/stores/demoStore";

export default function ReportsPage() {
  const routes = useWavepinStore((s) => s.routes);
  const trips = useWavepinStore((s) => s.trips);
  const vehicles = useWavepinStore((s) => s.vehicles);
  const alerts = useWavepinStore((s) => s.alerts);

  const [routeFilter, setRouteFilter] = useState("ALL");
  const [notice, setNotice] = useState<string | null>(null);

  const filteredTrips = trips.filter(
    (t) => routeFilter === "ALL" || t.routeId === routeFilter
  );

  const exportCsv = (reportName: string) => {
    const header = "TripID,Vehicle,Route,Status,ManualBoarded,CVBoarded,CollectedPHP,ExpectedPHP,LeakagePHP\n";
    const rows = filteredTrips
      .map((t) => {
        const v = vehicles.find((veh) => veh.id === t.vehicleId)?.plateNumber || t.vehicleId;
        const r = routes.find((rt) => rt.id === t.routeId)?.code || t.routeId;
        const leak = Math.max(0, t.expectedRevenue - t.revenueCollected);
        return `${t.id},${v},${r},${t.status},${t.totalBoarded},${t.cvBoarded},${t.revenueCollected},${t.expectedRevenue},${leak}`;
      })
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `wavepin-${reportName}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported wavepin-${reportName}.csv (${filteredTrips.length} rows).`);
  };

  const totalCollected = filteredTrips.reduce((s, t) => s + t.revenueCollected, 0);
  const totalExpected = filteredTrips.reduce((s, t) => s + t.expectedRevenue, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit & Revenue Reports</h1>
          <p className="text-sm text-muted-foreground">
            Export dual-validation summaries, trip ridership logs, and LTFRB compliance CSVs
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={routeFilter}
            onChange={(e) => setRouteFilter(e.target.value)}
            className="h-9 px-3 border rounded-md bg-card text-xs font-medium"
          >
            <option value="ALL">All Routes</option>
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} — {r.name}
              </option>
            ))}
          </select>
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="w-4 h-4 mr-1.5" /> Print / PDF
          </Button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            key: "ridership-audit",
            title: "Dual-Validation Ridership",
            desc: "Manual conductor vs YOLOv8 CV counts per trip and stop variance.",
            metric: `${filteredTrips.reduce((s, t) => s + t.totalBoarded, 0)} manual / ${filteredTrips.reduce((s, t) => s + t.cvBoarded, 0)} CV pax`,
          },
          {
            key: "revenue-leakage",
            title: "Revenue & Leakage Ledger",
            desc: "Collected fare vs FareConfig expected fare with variance breakdown.",
            metric: `₱${totalCollected.toLocaleString()} collected / ₱${Math.max(0, totalExpected - totalCollected).toLocaleString()} gap`,
          },
          {
            key: "discrepancy-log",
            title: "Discrepancy & Alert Audit",
            desc: "All flagged boarding/alighting alerts and operator resolution notes.",
            metric: `${alerts.length} alerts (${alerts.filter((a) => a.status === "RESOLVED").length} resolved)`,
          },
        ].map((card) => (
          <div key={card.key} className="p-5 rounded-xl border bg-card shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 font-semibold">
                <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                <span>{card.title}</span>
              </div>
              <p className="text-xs text-muted-foreground">{card.desc}</p>
              <div className="text-xs font-semibold text-primary pt-1">{card.metric}</div>
            </div>
            <Button size="sm" className="w-full" onClick={() => exportCsv(card.key)}>
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export CSV
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
