"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCheck, Camera, CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DemoAlert, useWavepinStore } from "@/stores/demoStore";

export default function AlertsPage() {
  const alerts = useWavepinStore((s) => s.alerts);
  const updateAlertStatus = useWavepinStore((s) => s.updateAlertStatus);
  const markAllAlertsReviewed = useWavepinStore((s) => s.markAllAlertsReviewed);

  const [statusFilter, setStatusFilter] = useState<"ALL" | DemoAlert["status"]>("ALL");
  const [inspecting, setInspecting] = useState<DemoAlert | null>(null);

  const filtered = alerts.filter((a) => statusFilter === "ALL" || a.status === statusFilter);
  const openCount = alerts.filter((a) => a.status === "OPEN").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">CV Discrepancy Alerts</h1>
          <p className="text-sm text-muted-foreground">
            Dual-validation variance feed comparing Conductor counts against YOLOv8 detections ({openCount} open)
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => markAllAlertsReviewed()}>
          <CheckCheck className="w-4 h-4 mr-1.5" /> Mark All Reviewed
        </Button>
      </div>

      {/* Status Filter */}
      <div className="inline-flex flex-wrap rounded-lg border bg-card p-1 text-xs gap-1">
        {(["ALL", "OPEN", "ACKNOWLEDGED", "RESOLVED", "DISMISSED"] as const).map((st) => (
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

      {/* Alerts List */}
      <div className="space-y-3">
        {filtered.map((a) => (
          <div
            key={a.id}
            className="p-4 rounded-xl border bg-card shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <AlertTriangle
                  className={`w-4 h-4 ${
                    a.severity === "HIGH" || a.severity === "CRITICAL"
                      ? "text-rose-500"
                      : "text-amber-500"
                  }`}
                />
                <span className="font-bold">{a.plateNumber}</span>
                <Badge
                  variant={
                    a.severity === "HIGH" || a.severity === "CRITICAL"
                      ? "destructive"
                      : "secondary"
                  }
                  className="text-[10px]"
                >
                  {a.severity}
                </Badge>
                <Badge variant="outline" className="text-[10px]">
                  {a.status}
                </Badge>
                <span className="text-xs text-muted-foreground">• {a.locationName}</span>
              </div>

              <div className="text-sm font-medium">
                Manual: <span className="font-bold">{a.manualCount}</span> vs CV:{" "}
                <span className="font-bold text-emerald-600">{a.cvCount}</span>{" "}
                <span className="text-amber-600 font-semibold">(Δ {a.diffCount} pax)</span>
              </div>
              <p className="text-xs text-muted-foreground">{a.notes}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setInspecting(a)}
              >
                <Camera className="w-3.5 h-3.5 mr-1.5" /> Review Footage
              </Button>
              {a.status !== "RESOLVED" && (
                <Button
                  size="sm"
                  onClick={() => updateAlertStatus(a.id, "RESOLVED")}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Resolve
                </Button>
              )}
              {a.status === "OPEN" && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => updateAlertStatus(a.id, "DISMISSED")}
                >
                  <XCircle className="w-3.5 h-3.5 mr-1" /> Dismiss
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Snapshot Evidence Modal */}
      {inspecting && (
        <div className="fixed inset-0 z-[100] !mt-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card border rounded-xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-lg">CV Snapshot Evidence — {inspecting.plateNumber}</h2>
                <p className="text-xs text-muted-foreground">
                  {inspecting.locationName} • {inspecting.routeName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspecting(null)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Close
              </button>
            </div>

            <div className="aspect-video rounded-lg bg-zinc-950 border border-zinc-800 overflow-hidden">
              <svg viewBox="0 0 420 230" className="w-full h-full">
                <rect width="420" height="230" fill="#09090B" />
                <rect x="45" y="18" width="330" height="194" rx="8" fill="#18181B" stroke="#27272A" />
                <line x1="55" y1="115" x2="365" y2="115" stroke="#10B981" strokeWidth="2.5" strokeDasharray="6 4" />
                <text x="64" y="36" fill="#A1A1AA" fontSize="10" fontFamily="monospace">
                  WAVEPIN EDGE CAM • {inspecting.plateNumber} • TRIP {inspecting.tripId.toUpperCase()}
                </text>
                <rect x="120" y="65" width="58" height="80" fill="none" stroke="#10B981" strokeWidth="2" rx="4" />
                <rect x="120" y="49" width="92" height="16" fill="#10B981" rx="2" />
                <text x="124" y="61" fill="#09090B" fontSize="9" fontWeight="bold">IN #212 (0.95)</text>
                <rect x="240" y="72" width="56" height="78" fill="none" stroke="#F59E0B" strokeWidth="2" rx="4" />
                <rect x="240" y="56" width="92" height="16" fill="#F59E0B" rx="2" />
                <text x="244" y="68" fill="#09090B" fontSize="9" fontWeight="bold">IN #213 (0.91)</text>
              </svg>
            </div>

            <div className="p-3 rounded-lg bg-muted/40 text-xs space-y-1">
              <div>
                <strong>Manual Count:</strong> {inspecting.manualCount} |{" "}
                <strong className="text-emerald-600">CV Count:</strong> {inspecting.cvCount} |{" "}
                <strong className="text-amber-600">Difference:</strong> {inspecting.diffCount}
              </div>
              <div className="text-muted-foreground">{inspecting.notes}</div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  updateAlertStatus(inspecting.id, "ACKNOWLEDGED");
                  setInspecting(null);
                }}
              >
                Acknowledge
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  updateAlertStatus(inspecting.id, "RESOLVED");
                  setInspecting(null);
                }}
              >
                Resolve Alert
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
