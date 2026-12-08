"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useWavepinStore } from "@/stores/demoStore";

export function DiscrepancyChart() {
  const vehicles = useWavepinStore((s) => s.vehicles);
  const alerts = useWavepinStore((s) => s.alerts);

  const data = vehicles.map((v) => ({
    vehicle: v.plateNumber,
    discrepancies: alerts
      .filter((a) => a.vehicleId === v.id)
      .reduce((sum, a) => sum + a.diffCount, 0),
  }));

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis dataKey="vehicle" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="discrepancies" fill="#f59e0b" name="Variance (pax)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
