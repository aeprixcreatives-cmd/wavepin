"use client";

import React from "react";
import { Wrench, CheckCircle2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWavepinStore } from "@/stores/demoStore";

export default function MaintenanceCheckerPage() {
  const maintenance = useWavepinStore((s) => s.maintenance);
  const togglePreTripCheck = useWavepinStore((s) => s.togglePreTripCheck);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Fleet Maintenance Checker</h1>
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            Roadmap Preview
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          GPS-derived odometer tracking, PMS oil/brake/tire wear alerts, and driver pre-trip inspection logs
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {maintenance.map((m) => {
          const kmToPms = m.nextOilKm - m.odometerKm;
          return (
            <div key={m.id} className="p-5 rounded-xl border bg-card space-y-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-600">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-base">{m.plateNumber}</div>
                    <div className="text-xs text-muted-foreground">{m.model}</div>
                  </div>
                </div>
                <Badge
                  variant={
                    m.ltfrbStatus === "OVERDUE"
                      ? "destructive"
                      : m.ltfrbStatus === "DUE_SOON"
                      ? "secondary"
                      : "default"
                  }
                >
                  {m.ltfrbStatus.replace("_", " ")}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-muted/40">
                  <div className="text-muted-foreground">Odometer</div>
                  <div className="font-bold mt-0.5">{m.odometerKm.toLocaleString()} km</div>
                </div>
                <div className="p-2.5 rounded-lg bg-muted/40">
                  <div className="text-muted-foreground">Next Oil PMS</div>
                  <div className={`font-bold mt-0.5 ${kmToPms <= 0 ? "text-rose-600" : ""}`}>
                    {kmToPms <= 0 ? `${Math.abs(kmToPms)} km OVER` : `in ${kmToPms.toLocaleString()} km`}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-muted/40">
                  <div className="text-muted-foreground">LTO Expiry</div>
                  <div className="font-bold mt-0.5">{m.ltoExpiry}</div>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Brake Pad Health</span>
                    <span className="font-bold">{m.brakeHealthPct}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${m.brakeHealthPct < 50 ? "bg-rose-600" : "bg-emerald-500"}`}
                      style={{ width: `${m.brakeHealthPct}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span>Tire Tread Health</span>
                    <span className="font-bold">{m.tireHealthPct}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full ${m.tireHealthPct < 50 ? "bg-amber-500" : "bg-emerald-500"}`}
                      style={{ width: `${m.tireHealthPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t text-xs">
                <span className="text-muted-foreground">{m.notes}</span>
                <Button
                  size="sm"
                  variant={m.preTripChecked ? "outline" : "default"}
                  onClick={() => togglePreTripCheck(m.vehicleId)}
                  className="shrink-0 ml-2"
                >
                  {m.preTripChecked ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-500" /> Checked
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Sign Pre-Trip
                    </>
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
