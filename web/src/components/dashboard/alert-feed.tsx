import React from "react";
import Link from "next/link";
import { AlertTriangle, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const mockAlerts = [
  { id: "alt-1", vehicle: "NDB-1024", text: "Manual (6) vs CV (8) at Stop 3", severity: "medium", time: "10m ago" },
  { id: "alt-2", vehicle: "ABC-5678", text: "Manual (15) vs CV (19) at Cubao", severity: "high", time: "25m ago" },
  { id: "alt-3", vehicle: "NCR-3421", text: "Vehicle near max seating capacity", severity: "low", time: "30m ago" },
];

export function AlertFeed() {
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

      <div className="space-y-2.5 text-xs">
        {mockAlerts.map((alert) => (
          <div
            key={alert.id}
            className="p-2.5 rounded-lg border bg-muted/30 flex items-start justify-between gap-2"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-medium">
                <span>{alert.vehicle}</span>
                <Badge
                  variant={alert.severity === "high" ? "destructive" : "secondary"}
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
    </div>
  );
}
