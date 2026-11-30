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

const data = [
  { route: "Cubao - Antipolo", revenue: 24500, projected: 26000 },
  { route: "EDSA Carousel", revenue: 38200, projected: 35000 },
  { route: "Quiapo - Fairview", revenue: 19800, projected: 21000 },
  { route: "Alabang - Lawton", revenue: 15400, projected: 16500 },
];

export function RevenueChart() {
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis dataKey="route" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} tickFormatter={(val) => `₱${val / 1000}k`} />
          <Tooltip formatter={(value: number) => [`₱${value.toLocaleString()}`, "Amount"]} />
          <Legend />
          <Bar dataKey="revenue" fill="#3b82f6" name="Collected Fare (₱)" radius={[4, 4, 0, 0]} />
          <Bar dataKey="projected" fill="#93c5fd" name="Projected Fare (₱)" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
