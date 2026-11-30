"use client";

import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const data = [
  { time: "06:00", manual: 12, cv: 12 },
  { time: "07:00", manual: 28, cv: 30 },
  { time: "08:00", manual: 45, cv: 47 },
  { time: "09:00", manual: 36, cv: 36 },
  { time: "10:00", manual: 22, cv: 23 },
  { time: "11:00", manual: 18, cv: 19 },
  { time: "12:00", manual: 30, cv: 32 },
  { time: "13:00", manual: 25, cv: 25 },
];

export function RidershipChart() {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis dataKey="time" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="manual"
            stroke="#2563eb"
            strokeWidth={2}
            name="Manual Conductor Count"
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="cv"
            stroke="#10b981"
            strokeWidth={2}
            strokeDasharray="4 4"
            name="YOLOv8 CV Count"
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
