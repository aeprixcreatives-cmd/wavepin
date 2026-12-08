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
  Legend,
} from "recharts";
import { useWavepinStore } from "@/stores/demoStore";

export function RevenueChart() {
  const routes = useWavepinStore((s) => s.routes);
  const trips = useWavepinStore((s) => s.trips);

  const data = routes.map((r) => {
    const routeTrips = trips.filter((t) => t.routeId === r.id);
    const collected = routeTrips.reduce((sum, t) => sum + t.revenueCollected, 0);
    const expected = routeTrips.reduce((sum, t) => sum + t.expectedRevenue, 0);
    return {
      route: r.code,
      revenue: collected,
      projected: expected,
    };
  });

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 24, left: 12, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis dataKey="route" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} tickFormatter={(val) => `₱${val.toLocaleString()}`} />
          <Tooltip formatter={(value: number) => [`₱${Number(value).toLocaleString()}`, "Amount"]} />
          <Legend />
          <Bar dataKey="revenue" fill="#10b981" name="Collected Fare (₱)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="projected" fill="#0ea5e9" name="Expected CV Fare (₱)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
