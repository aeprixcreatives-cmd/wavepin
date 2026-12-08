"use client";

import React from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Flame, MapPin, Clock, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useWavepinStore } from "@/stores/demoStore";

export default function HotspotsPage() {
  const hotspots = useWavepinStore((s) => s.hotspots);

  const chartData = hotspots.map((h) => ({
    zone: h.zoneName.split(" ").slice(0, 2).join(" "),
    waiting: h.avgHourlyWaiting,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Vendor & Business Hotspots</h1>
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              Roadmap Preview
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Identify high-foot-traffic waiting zones and peak commuter windows for street vendors and local businesses
          </p>
        </div>
      </div>

      <div className="p-5 rounded-xl border bg-card space-y-3 shadow-sm">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-500" /> Average Hourly Commuter Dwell Volume
        </h2>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="zone" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="waiting" fill="#10b981" name="Avg Waiting Riders / Hr" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {hotspots.map((hs) => (
          <div key={hs.id} className="p-5 rounded-xl border bg-card space-y-3 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-base flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="truncate">{hs.zoneName}</span>
                </div>
                <div className="text-xs text-muted-foreground truncate mt-0.5">{hs.corridor}</div>
              </div>
              <Badge className="shrink-0">Score {hs.vendorOpportunityScore}/100</Badge>
            </div>

            <div className="space-y-1.5 text-xs pt-1">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Avg Waiters/Hr
                </span>
                <span className="font-bold">{hs.avgHourlyWaiting} commuters</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Peak Window
                </span>
                <span className="font-medium text-right">{hs.peakHours}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Audience</span>
                <span className="font-medium">{hs.topDemographics}</span>
              </div>
              <div className="text-emerald-600 font-semibold pt-1">{hs.surgeTrend}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
