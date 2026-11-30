"use client";

import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const tripPassengerData = [
  { stop: "Terminal", manualLoad: 16, cvLoad: 16 },
  { stop: "Katipunan", manualLoad: 22, cvLoad: 22 },
  { stop: "Ligaya", manualLoad: 25, cvLoad: 25 },
  { stop: "Masinag", manualLoad: 27, cvLoad: 29 },
  { stop: "Cogeo Gate", manualLoad: 26, cvLoad: 28 },
  { stop: "Antipolo Town", manualLoad: 18, cvLoad: 20 },
];

export function PassengerChart() {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={tripPassengerData}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorManual" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="colorCV" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
          <XAxis dataKey="stop" tick={{ fontSize: 11 }} />
          <YAxis tick={{ fontSize: 11 }} />
          <Tooltip />
          <Legend />
          <Area
            type="monotone"
            dataKey="manualLoad"
            stroke="#2563eb"
            fillOpacity={1}
            fill="url(#colorManual)"
            name="Manual Count (Conductor)"
          />
          <Area
            type="monotone"
            dataKey="cvLoad"
            stroke="#10b981"
            fillOpacity={1}
            fill="url(#colorCV)"
            name="CV Validated Count (YOLOv8)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
