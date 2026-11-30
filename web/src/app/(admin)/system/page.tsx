import type { Metadata } from "next";
import { Server, Activity, Database, Cpu, Wifi } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "System Health | Admin",
  description: "Monitor backend services, queues, and CV inference pipelines",
};

export default function SystemHealthPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Health & Services</h1>
        <p className="text-sm text-muted-foreground">
          Real-time status of Node.js API, TimescaleDB, Redis Bull Queues, and YOLOv8 CV workers
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">API Server</span>
            <Server className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold">Online</div>
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
            Latency: 28ms
          </Badge>
        </div>

        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">TimescaleDB</span>
            <Database className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold">Healthy</div>
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
            Hypertables Active
          </Badge>
        </div>

        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Redis BullMQ</span>
            <Cpu className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold">3 Active Jobs</div>
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            0 Failed
          </Badge>
        </div>

        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">CV Worker Farm</span>
            <Activity className="w-4 h-4 text-primary" />
          </div>
          <div className="text-xl font-bold">6 Instances</div>
          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
            YOLOv8 + ByteTrack
          </Badge>
        </div>
      </div>
    </div>
  );
}
