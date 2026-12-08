"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, AlertTriangle, Bus, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWavepinStore } from "@/stores/demoStore";

export default function TripDetailPage({ params }: { params: { id: string } }) {
  const trips = useWavepinStore((s) => s.trips);
  const vehicles = useWavepinStore((s) => s.vehicles);
  const routes = useWavepinStore((s) => s.routes);
  const alerts = useWavepinStore((s) => s.alerts);
  const updateAlertStatus = useWavepinStore((s) => s.updateAlertStatus);

  const trip = trips.find((t) => t.id === params.id) || trips[0];
  const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
  const route = routes.find((r) => r.id === trip.routeId);
  const tripAlerts = alerts.filter((a) => a.tripId === trip.id);
  const [resolutionMsg, setResolutionMsg] = useState<string | null>(null);

  const variance = trip.cvBoarded - trip.totalBoarded;
  const leakage = Math.max(0, trip.expectedRevenue - trip.revenueCollected);

  const handleResolveTripAlerts = (choice: "CV" | "MANUAL") => {
    tripAlerts.forEach((a) => {
      if (a.status === "OPEN" || a.status === "ACKNOWLEDGED") {
        updateAlertStatus(
          a.id,
          "RESOLVED",
          choice === "CV"
            ? "Operator accepted YOLOv8 CV count as authoritative."
            : "Operator verified manual conductor count."
        );
      }
    });
    setResolutionMsg(
      choice === "CV"
        ? "Reconciled: CV count accepted and open trip alerts marked RESOLVED."
        : "Reconciled: Manual count retained and open trip alerts marked RESOLVED."
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/trips" className="p-2 border rounded-lg hover:bg-muted transition">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight font-mono">
              {trip.id.toUpperCase()}
            </h1>
            <Badge variant={trip.status === "IN_PROGRESS" ? "default" : "secondary"}>
              {trip.status}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            <Bus className="w-3.5 h-3.5 inline mr-1" />
            {vehicle?.plateNumber} • {route?.name}
          </p>
        </div>
      </div>

      {resolutionMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {resolutionMsg}
        </div>
      )}

      {/* Dual Validation Comparison Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border bg-card">
          <div className="text-xs text-muted-foreground">Manual Conductor Boarded</div>
          <div className="text-2xl font-bold mt-1">{trip.totalBoarded} pax</div>
          <div className="text-xs text-muted-foreground mt-1">
            Alighted: {trip.totalAlighted}
          </div>
        </div>
        <div className="p-4 rounded-xl border bg-card">
          <div className="text-xs text-muted-foreground">YOLOv8 CV Boarded</div>
          <div className="text-2xl font-bold mt-1 text-emerald-600">{trip.cvBoarded} pax</div>
          <div className="text-xs text-muted-foreground mt-1">
            Variance: {variance >= 0 ? `+${variance}` : variance} pax
          </div>
        </div>
        <div className="p-4 rounded-xl border bg-card">
          <div className="text-xs text-muted-foreground">Collected vs Expected</div>
          <div className="text-2xl font-bold mt-1">₱{trip.revenueCollected.toLocaleString()}</div>
          <div className="text-xs text-muted-foreground mt-1">
            Expected: ₱{trip.expectedRevenue.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-xl border bg-card">
          <div className="text-xs text-muted-foreground">Estimated Leakage</div>
          <div className={`text-2xl font-bold mt-1 ${leakage > 0 ? "text-amber-600" : "text-emerald-600"}`}>
            ₱{leakage.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Max Occupancy: {trip.maxOccupancy}/{vehicle?.capacity}
          </div>
        </div>
      </div>

      {/* Reconciliation Actions + Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-xl border bg-card space-y-4">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" /> Stop & Event Timeline
          </h2>
          {trip.events.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Completed trip summary archived ({trip.totalBoarded} manual / {trip.cvBoarded} CV).
            </p>
          ) : (
            <div className="space-y-2.5">
              {trip.events.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-lg border bg-muted/25 flex items-center justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold flex items-center gap-2">
                      <Badge variant={ev.source === "COMPUTER_VISION" ? "default" : "secondary"} className="text-[10px]">
                        {ev.source === "COMPUTER_VISION" ? "CV YOLOv8" : "MANUAL"}
                      </Badge>
                      <span>{ev.type}</span>
                      <span>• {ev.count} pax</span>
                      {ev.fareAmount && <span className="text-emerald-600">(₱{ev.fareAmount})</span>}
                    </div>
                    <div className="text-muted-foreground">{ev.location}</div>
                  </div>
                  <span className="text-muted-foreground">{ev.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-xl border bg-card space-y-4 h-fit">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" /> Audit Resolution
          </h2>
          <p className="text-xs text-muted-foreground">
            Compare manual ticketed tallies against overhead CV detections and settle open trip flags.
          </p>
          <div className="space-y-2">
            <Button
              size="sm"
              className="w-full"
              onClick={() => handleResolveTripAlerts("CV")}
            >
              Accept CV Count ({trip.cvBoarded} pax)
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => handleResolveTripAlerts("MANUAL")}
            >
              Keep Conductor Count ({trip.totalBoarded} pax)
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
