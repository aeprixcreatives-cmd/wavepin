"use client";

import React, { useState } from "react";
import { ShieldAlert, CheckCircle2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWavepinStore } from "@/stores/demoStore";

export default function EnforcerMonitorPage() {
  const vehicles = useWavepinStore((s) => s.vehicles);
  const routes = useWavepinStore((s) => s.routes);
  const trips = useWavepinStore((s) => s.trips);
  const appendAudit = useWavepinStore((s) => s.appendAudit);

  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Public Officers Anti-Overloading Monitor</h1>
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              Roadmap Preview
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Read-only LGU / LTFRB roadside compliance view comparing live CV + manual occupancy against legal capacity
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vehicles.map((v) => {
          const route = routes.find((r) => r.id === v.routeId);
          const activeTrip = trips.find((t) => t.vehicleId === v.id && t.status === "IN_PROGRESS");
          const occupancy = activeTrip
            ? Math.max(0, activeTrip.totalBoarded - activeTrip.totalAlighted)
            : 0;
          const loadPct = v.capacity > 0 ? Math.round((occupancy / v.capacity) * 100) : 0;
          const isOverloaded = occupancy > v.capacity;
          const isFlagged = flaggedIds.includes(v.id);

          return (
            <div
              key={v.id}
              className={`p-5 rounded-xl border bg-card space-y-4 shadow-sm ${
                isOverloaded ? "border-rose-500/60 ring-1 ring-rose-500/30" : ""
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-bold text-lg">{v.plateNumber}</div>
                  <div className="text-xs text-muted-foreground">{route?.code} • {v.type}</div>
                </div>
                {isOverloaded ? (
                  <Badge variant="destructive" className="flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" /> OVERLOADED
                  </Badge>
                ) : (
                  <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    COMPLIANT
                  </Badge>
                )}
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Live Load vs Legal Cap</span>
                  <span className={`font-bold ${isOverloaded ? "text-rose-600" : ""}`}>
                    {occupancy} / {v.capacity} pax ({loadPct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full ${
                      isOverloaded ? "bg-rose-600" : loadPct >= 85 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(100, loadPct)}%` }}
                  />
                </div>
              </div>

              <div className="flex justify-between items-center pt-1">
                <span className="text-[11px] text-muted-foreground">
                  {v.speed} km/h • CV {v.cvStatus}
                </span>
                {isFlagged ? (
                  <span className="text-xs font-semibold text-amber-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Citation Logged
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant={isOverloaded ? "destructive" : "outline"}
                    onClick={() => {
                      setFlaggedIds((prev) => [...prev, v.id]);
                      appendAudit(
                        "LGU Enforcer",
                        "OPERATOR",
                        isOverloaded ? "Logged Overloading Violation" : "Logged Checkpoint Clearance",
                        `${v.plateNumber} (${occupancy}/${v.capacity} pax)`
                      );
                    }}
                  >
                    {isOverloaded ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Flag Violation
                      </>
                    ) : (
                      "Log Inspection"
                    )}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
