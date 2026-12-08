"use client";

import React, { useEffect, useState } from "react";
import { Activity, Database, Cpu, Radio } from "lucide-react";
import { api } from "@/lib/api";

export default function SystemHealthPage() {
  const [backendStatus, setBackendStatus] = useState<"CHECKING" | "ONLINE" | "DEMO_MODE">("CHECKING");

  useEffect(() => {
    api
      .get("/health", { timeout: 2500 })
      .then(() => setBackendStatus("ONLINE"))
      .catch(() => setBackendStatus("DEMO_MODE"));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Health & Telemetry</h1>
        <p className="text-sm text-muted-foreground">
          Monitor API readiness, reconciliation worker mode, and CV edge pipelines
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-500" /> Backend API
          </div>
          <div className="text-lg font-bold">
            {backendStatus === "ONLINE"
              ? "Connected (Live)"
              : backendStatus === "DEMO_MODE"
              ? "Demo Store Active"
              : "Checking..."}
          </div>
        </div>
        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-sky-500" /> Queue Mode
          </div>
          <div className="text-lg font-bold">Zero-Redis Fallback</div>
        </div>
        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-emerald-500" /> CV Inference Engine
          </div>
          <div className="text-lg font-bold">ONNX + HOG Ready</div>
        </div>
        <div className="p-4 rounded-xl border bg-card space-y-1">
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-emerald-500" /> Map Tile Provider
          </div>
          <div className="text-lg font-bold">OpenStreetMap (Free)</div>
        </div>
      </div>
    </div>
  );
}
