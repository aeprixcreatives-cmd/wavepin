"use client";

import React from "react";
import { History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useWavepinStore } from "@/stores/demoStore";

export default function AuditLogPage() {
  const auditLogs = useWavepinStore((s) => s.auditLogs);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <History className="w-6 h-6 text-emerald-500" /> Security & Action Audit Log
        </h1>
        <p className="text-sm text-muted-foreground">
          Live trail of alert resolutions, user role changes, fare matrix updates, and trip events
        </p>
      </div>

      <div className="rounded-xl border bg-card shadow-sm divide-y">
        {auditLogs.map((log) => (
          <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{log.actor}</span>
                <Badge variant="outline" className="text-[10px]">
                  {log.role}
                </Badge>
                <span className="text-emerald-600 font-medium">{log.action}</span>
              </div>
              <div className="text-xs text-muted-foreground">Target: {log.target}</div>
            </div>
            <span className="text-xs text-muted-foreground">
              {new Date(log.timestamp).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
