"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

interface AlertItem {
  id: string;
  vehicle: string;
  text: string;
  severity: string;
  time: string;
}

export function AlertFeed() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const socket = getSocket();

    const fetchAlerts = async () => {
      try {
        const res = await api.get("/discrepancies?limit=5");
        const raw = res.data?.data || [];
        const mapped: AlertItem[] = (Array.isArray(raw) ? raw : []).slice(0, 5).map((a: any) => ({
          id: a.id,
          vehicle: a.vehicle?.plateNumber || a.vehicleId?.slice(0, 8) || "Vehicle",
          text: `Manual (${a.manualCount ?? 0}) vs CV (${a.cvCount ?? 0}) • Δ ${a.diffCount ?? a.discrepancy ?? 0}`,
          severity: (a.severity || "medium").toLowerCase(),
          time: a.createdAt
            ? new Date(a.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            : "Recent",
        }));
        setAlerts(mapped);
      } catch {
        setAlerts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
    socket.emit("join:room", "monitoring:alerts");

    const onAlert = () => fetchAlerts();
    socket.on("discrepancy:alert", onAlert);
    return () => {
      socket.off("discrepancy:alert", onAlert);
    };
  }, []);

  return (
    <div className="p-4 border rounded-xl bg-card shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-500" /> Discrepancy Alerts
        </h3>
        <Link href="/alerts" className="text-xs text-primary hover:underline">
          View all
        </Link>
      </div>

      {loading ? (
        <div className="py-4 text-xs text-muted-foreground text-center">Loading alerts...</div>
      ) : alerts.length === 0 ? (
        <div className="py-4 text-xs text-muted-foreground text-center">
          No open discrepancy alerts.
        </div>
      ) : (
        <div className="space-y-2.5 text-xs">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="p-2.5 rounded-lg border bg-muted/30 flex items-start justify-between gap-2"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 font-medium">
                  <span>{alert.vehicle}</span>
                  <Badge
                    variant={alert.severity === "high" || alert.severity === "critical" ? "destructive" : "secondary"}
                    className="text-[9px] px-1 py-0 uppercase"
                  >
                    {alert.severity}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-[11px] leading-tight">{alert.text}</p>
              </div>
              <span className="text-[10px] text-muted-foreground whitespace-nowrap">{alert.time}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
