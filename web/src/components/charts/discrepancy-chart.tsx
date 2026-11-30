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

const data = [
  { vehicle: "NDB-1024", discrepancies: 2 },
  { vehicle: "ABC-5678", discrepancies: 5 },
  { vehicle: "XYZ-9012", discrepancies: 1 },
  { vehicle: "NCR-3421", discrepancies: 4 },
  { vehicle: "PQR-1122", discrepancies: 0 },
];

export function DiscrepancyChart() {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis dataKey="vehicle" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="discrepancies" fill="#f59e0b" name="Discrepancy Events" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
