import type { Metadata } from "next";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Discrepancy Alerts",
  description: "Audit passenger count discrepancies between manual and CV sensors",
};

const alertsMock = [
  { id: "alt-101", vehicle: "NDB-1024", trip: "TRIP-801", stop: "Masinag Junction", manualCount: 6, cvCount: 8, diff: 2, severity: "medium", time: "10 mins ago" },
  { id: "alt-102", vehicle: "ABC-5678", trip: "TRIP-802", stop: "Cubao Terminal", manualCount: 15, cvCount: 19, diff: 4, severity: "high", time: "25 mins ago" },
  { id: "alt-103", vehicle: "XYZ-9012", trip: "TRIP-798", stop: "Katipunan Ave", manualCount: 4, cvCount: 5, diff: 1, severity: "low", time: "1 hour ago" },
];

export default function AlertsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Discrepancy Alerts</h1>
          <p className="text-sm text-muted-foreground">
            Passenger count mismatches between conductor manual clicks and Computer Vision models
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <CheckCircle2 className="w-4 h-4 mr-2" /> Mark All Reviewed
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        {alertsMock.map((alert) => (
          <div
            key={alert.id}
            className="p-5 border rounded-xl bg-card shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-4">
              <div
                className={`p-3 rounded-lg ${
                  alert.severity === "high"
                    ? "bg-rose-100 text-rose-600"
                    : alert.severity === "medium"
                    ? "bg-amber-100 text-amber-600"
                    : "bg-blue-100 text-blue-600"
                }`}
              >
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{alert.vehicle}</span>
                  <Badge variant="outline" className="font-mono text-xs">
                    {alert.trip}
                  </Badge>
                  <Badge
                    variant={
                      alert.severity === "high"
                        ? "destructive"
                        : alert.severity === "medium"
                        ? "default"
                        : "secondary"
                    }
                  >
                    {alert.severity.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Stop: <span className="text-foreground font-medium">{alert.stop}</span> — Conductor logged{" "}
                  <span className="font-medium">{alert.manualCount}</span> vs CV counted{" "}
                  <span className="font-medium">{alert.cvCount}</span> (+{alert.diff} pax mismatch)
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{alert.time}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <Button size="sm" variant="outline">
                Review Footage
              </Button>
              <Button size="sm" variant="default">
                Resolve
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
