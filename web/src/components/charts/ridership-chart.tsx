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
import { useWavepinStore } from "@/stores/demoStore";

export function RidershipChart() {
  const trips = useWavepinStore((s) => s.trips);

  // Build reactive hourly ridership curve incorporating live demo trip activity
  const extraBoarded = Math.max(
    0,
    trips.reduce((sum, t) => sum + t.totalBoarded, 0) - 364
  );
  const extraCv = Math.max(
    0,
    trips.reduce((sum, t) => sum + t.cvBoarded, 0) - 377
  );

  const data = [
    { time: "06:00", manual: 32, cv: 33 },
    { time: "07:00", manual: 64, cv: 67 },
    { time: "08:00", manual: 88, cv: 92 },
    { time: "09:00", manual: 54, cv: 56 },
    { time: "10:00", manual: 41, cv: 41 },
    { time: "11:00", manual: 38, cv: 39 },
    { time: "12:00", manual: 47 + extraBoarded, cv: 49 + extraCv },
  ];

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 24, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis dataKey="time" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey="manual"
            stroke="#0ea5e9"
            strokeWidth={2.5}
            name="Manual Conductor Count"
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="cv"
            stroke="#10b981"
            strokeWidth={2.5}
            strokeDasharray="5 4"
            name="YOLOv8 CV Count"
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
