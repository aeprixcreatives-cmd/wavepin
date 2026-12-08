"use client";

import React, { useState } from "react";
import {
  Plus,
  Minus,
  Receipt,
  Camera,
  AlertOctagon,
  Calculator,
  Wallet,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useWavepinStore } from "@/stores/demoStore";

export default function DriverHubPage() {
  const trips = useWavepinStore((s) => s.trips);
  const vehicles = useWavepinStore((s) => s.vehicles);
  const routes = useWavepinStore((s) => s.routes);
  const recordDriverBoarding = useWavepinStore((s) => s.recordDriverBoarding);
  const recordDriverAlighting = useWavepinStore((s) => s.recordDriverAlighting);
  const recordDriverFare = useWavepinStore((s) => s.recordDriverFare);
  const triggerCvMismatch = useWavepinStore((s) => s.triggerCvMismatch);
  const appendAudit = useWavepinStore((s) => s.appendAudit);

  const activeTrips = trips.filter((t) => t.status === "IN_PROGRESS");
  const [selectedTripId, setSelectedTripId] = useState<string>(
    activeTrips[0]?.id || "trp-1001"
  );
  const [cashTendered, setCashTendered] = useState<number>(50);
  const [fareClass, setFareClass] = useState<"REGULAR" | "STUDENT" | "SENIOR" | "PWD">("REGULAR");
  const [banner, setBanner] = useState<string | null>(null);

  const trip = activeTrips.find((t) => t.id === selectedTripId) || activeTrips[0] || trips[0];
  const vehicle = vehicles.find((v) => v.id === trip.vehicleId);
  const route = routes.find((r) => r.id === trip.routeId);
  const onboard = Math.max(0, trip.totalBoarded - trip.totalAlighted);
  const capacity = vehicle?.capacity || 23;
  const unitFare = fareClass === "REGULAR" ? 18 : 14.4;
  const changeDue = Math.max(0, cashTendered - unitFare);

  const showToast = (msg: string) => {
    setBanner(msg);
    setTimeout(() => setBanner(null), 2600);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Driver & Conductor Hub</h1>
          <p className="text-sm text-muted-foreground">
            Tactile cabin counter, LTFRB fare & change helper, and automated boundary remittance
          </p>
        </div>
        <select
          value={trip.id}
          onChange={(e) => setSelectedTripId(e.target.value)}
          className="h-9 px-3 border rounded-md bg-card text-xs font-semibold"
        >
          {activeTrips.map((t) => {
            const v = vehicles.find((veh) => veh.id === t.vehicleId);
            return (
              <option key={t.id} value={t.id}>
                {v?.plateNumber} ({t.id.toUpperCase()})
              </option>
            );
          })}
        </select>
      </div>

      {banner && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {banner}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Simulated Mobile Device Frame */}
        <div className="lg:col-span-5 mx-auto w-full max-w-sm rounded-[28px] border-4 border-zinc-800 bg-card p-5 shadow-xl space-y-5">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <div className="font-bold text-sm">{vehicle?.plateNumber}</div>
              <div className="text-[11px] text-muted-foreground">{route?.code}</div>
            </div>
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              <Camera className="w-3 h-3 mr-1" /> CV {vehicle?.cvStatus}
            </Badge>
          </div>

          {/* Big Occupancy Display */}
          <div className="p-4 rounded-2xl bg-zinc-950 text-white text-center space-y-1">
            <div className="text-[11px] uppercase tracking-widest text-zinc-400">
              Onboard Passengers
            </div>
            <div className="text-5xl font-black tracking-tight text-emerald-400">
              {onboard}
              <span className="text-xl text-zinc-500 font-semibold"> / {capacity}</span>
            </div>
            <div className="text-xs text-zinc-400 pt-1">
              Manual: {trip.totalBoarded} • CV Verified: {trip.cvBoarded}
            </div>
          </div>

          {/* Tactile Board / Alight Buttons */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                recordDriverBoarding(trip.id, 1);
                showToast(`+1 Boarding logged on ${vehicle?.plateNumber} (Dashboard synced)`);
              }}
              className="h-20 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-extrabold text-lg flex flex-col items-center justify-center shadow-md transition"
            >
              <Plus className="w-6 h-6" />
              <span>BOARD</span>
            </button>

            <button
              type="button"
              onClick={() => {
                recordDriverAlighting(trip.id, 1);
                showToast(`-1 Alighting logged on ${vehicle?.plateNumber}`);
              }}
              className="h-20 rounded-2xl bg-zinc-800 hover:bg-zinc-700 active:scale-[0.98] text-white font-extrabold text-lg flex flex-col items-center justify-center shadow-md transition"
            >
              <Minus className="w-6 h-6" />
              <span>ALIGHT</span>
            </button>
          </div>

          {/* Quick Ticket Issue */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-muted-foreground">Quick Fare Collection</div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                onClick={() => {
                  recordDriverFare(trip.id, "REGULAR", 1);
                  showToast("Collected Regular Fare ₱18.00");
                }}
              >
                <Receipt className="w-3.5 h-3.5 mr-1.5" /> Regular ₱18
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  recordDriverFare(trip.id, "STUDENT", 1);
                  showToast("Collected Discounted Fare ₱14.40");
                }}
              >
                <Receipt className="w-3.5 h-3.5 mr-1.5" /> Student/Sr ₱14.40
              </Button>
            </div>
          </div>

          {/* Demo Triggers */}
          <div className="pt-3 border-t space-y-2">
            <Button
              size="sm"
              variant="outline"
              className="w-full border-amber-500/40 text-amber-600 hover:bg-amber-500/10"
              onClick={() => {
                triggerCvMismatch(trip.id);
                showToast("Simulated +3 unrecorded CV boardings -> Alert pushed to Operator!");
              }}
            >
              <Camera className="w-3.5 h-3.5 mr-1.5" /> Simulate CV Mismatch Alert
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="w-full"
              onClick={() => {
                appendAudit(
                  "Roberto Reyes",
                  "DRIVER",
                  "Triggered Roadside SOS / Breakdown Ping",
                  `${vehicle?.plateNumber} at ${vehicle?.lat.toFixed(4)}, ${vehicle?.lng.toFixed(4)}`
                );
                showToast(`SOS sent to Operator Dispatch with ${onboard} onboard passengers.`);
              }}
            >
              <AlertOctagon className="w-3.5 h-3.5 mr-1.5" /> 1-Tap Breakdown / SOS
            </Button>
          </div>
        </div>

        {/* Driver Convenience Tools */}
        <div className="lg:col-span-7 space-y-5">
          {/* Smart LTFRB Fare & Change Calculator */}
          <div className="p-5 rounded-xl border bg-card space-y-4 shadow-sm">
            <h2 className="font-semibold text-base flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-500" /> LTFRB Fare & Instant Change Helper
            </h2>
            <div className="flex flex-wrap gap-2">
              {(["REGULAR", "STUDENT", "SENIOR", "PWD"] as const).map((fc) => (
                <button
                  key={fc}
                  type="button"
                  onClick={() => setFareClass(fc)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    fareClass === fc
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted/40 hover:bg-muted"
                  }`}
                >
                  {fc} ({fc === "REGULAR" ? "₱18.00" : "₱14.40 • 20% off"})
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground mr-1">Passenger Cash:</span>
              {[20, 50, 100, 200, 500].map((bill) => (
                <button
                  key={bill}
                  type="button"
                  onClick={() => setCashTendered(bill)}
                  className={`px-3 py-1.5 rounded-md border font-semibold ${
                    cashTendered === bill ? "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300" : "bg-background"
                  }`}
                >
                  ₱{bill}
                </button>
              ))}
            </div>
            <div className="p-4 rounded-lg bg-muted/40 flex items-center justify-between">
              <div className="text-xs text-muted-foreground">
                Fare: <strong>₱{unitFare.toFixed(2)}</strong> • Cash: <strong>₱{cashTendered}</strong>
              </div>
              <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                Change Due: ₱{changeDue.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Automated Shift Remittance / Kita Sheet */}
          <div className="p-5 rounded-xl border bg-card space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-500" /> Automated Shift Remittance ("Kita") Sheet
              </h2>
              <Badge variant="outline" className="text-[10px] text-emerald-600 border-emerald-500/30">
                CV Audit Linked
              </Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg border bg-muted/30">
                <div className="text-muted-foreground">Gross Collected</div>
                <div className="text-lg font-bold mt-1">₱{trip.revenueCollected.toFixed(2)}</div>
              </div>
              <div className="p-3 rounded-lg border bg-muted/30">
                <div className="text-muted-foreground">Driver Share (45%)</div>
                <div className="text-lg font-bold mt-1 text-emerald-600">
                  ₱{(trip.revenueCollected * 0.45).toFixed(2)}
                </div>
              </div>
              <div className="p-3 rounded-lg border bg-muted/30">
                <div className="text-muted-foreground">Conductor (15%)</div>
                <div className="text-lg font-bold mt-1 text-sky-600">
                  ₱{(trip.revenueCollected * 0.15).toFixed(2)}
                </div>
              </div>
              <div className="p-3 rounded-lg border bg-muted/30">
                <div className="text-muted-foreground">Operator Net (40%)</div>
                <div className="text-lg font-bold mt-1">
                  ₱{(trip.revenueCollected * 0.4).toFixed(2)}
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Protects honest drivers and conductors with timestamped YOLOv8 entry/exit proof at end-of-shift handoff.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
