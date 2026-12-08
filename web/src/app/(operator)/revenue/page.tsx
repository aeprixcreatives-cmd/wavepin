"use client";

import React, { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp, PhilippinePeso, AlertTriangle, Calculator, Sparkles } from "lucide-react";
import { RevenueChart } from "@/components/charts/revenue-chart";
import { useWavepinStore } from "@/stores/demoStore";

export default function RevenuePredictorPage() {
  const routes = useWavepinStore((s) => s.routes);
  const vehicles = useWavepinStore((s) => s.vehicles);
  const trips = useWavepinStore((s) => s.trips);
  const fareConfigs = useWavepinStore((s) => s.fareConfigs);

  const [selectedRouteId, setSelectedRouteId] = useState<string>("ALL");
  const [horizon, setHorizon] = useState<"SHIFT" | "DAILY" | "WEEKLY" | "MONTHLY">("DAILY");
  const [loadFactorPct, setLoadFactorPct] = useState<number>(82);
  const [tripsPerUnitPerDay, setTripsPerUnitPerDay] = useState<number>(6);

  const totalCollected = trips.reduce((s, t) => s + t.revenueCollected, 0);
  const totalExpected = trips.reduce((s, t) => s + t.expectedRevenue, 0);
  const totalLeakage = Math.max(0, totalExpected - totalCollected);
  const leakagePct = totalExpected > 0 ? ((totalLeakage / totalExpected) * 100).toFixed(1) : "0.0";

  const prediction = useMemo(() => {
    const activeVehicles = vehicles.filter(
      (v) => v.isActive && (selectedRouteId === "ALL" || v.routeId === selectedRouteId)
    );

    const horizonMultiplier =
      horizon === "SHIFT" ? 0.5 : horizon === "DAILY" ? 1 : horizon === "WEEKLY" ? 6.5 : 26;

    let dailyExpected = 0;
    for (const v of activeVehicles) {
      const regFare =
        fareConfigs.find((f) => f.routeId === v.routeId && f.fareType === "REGULAR") ||
        fareConfigs[0];
      const avgTripFare = regFare ? regFare.baseFare + regFare.perKmRate * 3.5 : 21;
      // Average turnover per round trip ~ 1.8x seating capacity * load factor
      const estPaxPerTrip = v.capacity * 1.8 * (loadFactorPct / 100);
      dailyExpected += estPaxPerTrip * avgTripFare * tripsPerUnitPerDay;
    }

    const expected = Math.round(dailyExpected * horizonMultiplier);
    const conservative = Math.round(expected * 0.84);
    const peak = Math.round(expected * 1.18);

    return {
      unitCount: activeVehicles.length,
      conservative,
      expected,
      peak,
    };
  }, [vehicles, fareConfigs, selectedRouteId, horizon, loadFactorPct, tripsPerUnitPerDay]);

  const hourlyCurve = useMemo(() => {
    const base = prediction.expected / (horizon === "SHIFT" ? 6 : 12);
    const weights = [
      { hour: "5 AM", w: 0.7 },
      { hour: "7 AM", w: 1.45 },
      { hour: "9 AM", w: 1.15 },
      { hour: "12 PM", w: 0.9 },
      { hour: "3 PM", w: 0.85 },
      { hour: "5 PM", w: 1.5 },
      { hour: "7 PM", w: 1.25 },
      { hour: "9 PM", w: 0.6 },
    ];
    return weights.map((item) => ({
      hour: item.hour,
      expected: Math.round(base * item.w),
      conservative: Math.round(base * item.w * 0.84),
    }));
  }, [prediction.expected, horizon]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            Expected Income Predictor & Revenue Audit
          </h1>
          <p className="text-sm text-muted-foreground">
            Forecast shift/daily earnings from LTFRB fare matrices, fleet capacity, and CV-verified load factors
          </p>
        </div>
        <div className="inline-flex rounded-lg border bg-card p-1 text-xs">
          {(["SHIFT", "DAILY", "WEEKLY", "MONTHLY"] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizon(h)}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                horizon === h
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {h}
            </button>
          ))}
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> Predicted ({horizon})
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            ₱{prediction.expected.toLocaleString()}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Range: ₱{prediction.conservative.toLocaleString()} – ₱{prediction.peak.toLocaleString()}
          </div>
        </div>

        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <PhilippinePeso className="w-3.5 h-3.5 text-sky-500" /> Collected Today
          </div>
          <div className="text-2xl font-bold">₱{totalCollected.toLocaleString()}</div>
          <div className="text-[11px] text-muted-foreground">
            Across {trips.length} monitored trips
          </div>
        </div>

        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" /> CV-Verified Expected
          </div>
          <div className="text-2xl font-bold">₱{totalExpected.toLocaleString()}</div>
          <div className="text-[11px] text-muted-foreground">
            Based on FareConfig + YOLOv8 counts
          </div>
        </div>

        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Estimated Leakage
          </div>
          <div className="text-2xl font-bold text-amber-600">
            ₱{totalLeakage.toLocaleString()}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {leakagePct}% variance vs CV baseline
          </div>
        </div>
      </div>

      {/* Interactive Predictor Controls + Hourly Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-xl border bg-card space-y-5">
          <div className="flex items-center gap-2 font-semibold text-base">
            <Calculator className="w-4 h-4 text-emerald-500" />
            <span>Forecast Simulator Controls</span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="font-medium block mb-1.5">Target Corridor</label>
              <select
                value={selectedRouteId}
                onChange={(e) => setSelectedRouteId(e.target.value)}
                className="w-full h-9 px-2.5 border rounded-md bg-background text-sm"
              >
                <option value="ALL">Entire Fleet ({vehicles.filter((v) => v.isActive).length} units)</option>
                {routes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} — {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label className="font-medium">Expected Load Factor</label>
                <span className="font-bold text-emerald-600">{loadFactorPct}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={100}
                value={loadFactorPct}
                onChange={(e) => setLoadFactorPct(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <label className="font-medium">Trips / Unit / Day</label>
                <span className="font-bold text-emerald-600">{tripsPerUnitPerDay} trips</span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                value={tripsPerUnitPerDay}
                onChange={(e) => setTripsPerUnitPerDay(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>

            <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 space-y-1">
              <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                Active Forecast Summary ({prediction.unitCount} units)
              </div>
              <div className="text-muted-foreground">
                Conservative: <strong>₱{prediction.conservative.toLocaleString()}</strong>
              </div>
              <div className="text-muted-foreground">
                Peak Rush Scenario: <strong>₱{prediction.peak.toLocaleString()}</strong>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 p-5 rounded-xl border bg-card space-y-3">
          <h2 className="font-semibold text-base">Hourly Income Forecast Window</h2>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyCurve} margin={{ top: 10, right: 20, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `₱${v}`} />
                <Tooltip formatter={(val: number) => [`₱${Number(val).toLocaleString()}`, "Projected"]} />
                <Area
                  type="monotone"
                  dataKey="expected"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.2}
                  strokeWidth={2.5}
                  name="Expected Income"
                />
                <Area
                  type="monotone"
                  dataKey="conservative"
                  stroke="#0ea5e9"
                  fill="#0ea5e9"
                  fillOpacity={0.08}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  name="Conservative Baseline"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Route Revenue Comparison */}
      <div className="p-5 rounded-xl border bg-card space-y-3">
        <h2 className="font-semibold text-base">Collected vs CV-Expected Fare by Route</h2>
        <RevenueChart />
      </div>
    </div>
  );
}
