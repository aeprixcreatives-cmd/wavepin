import type { Metadata } from "next";
import { Shield, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Audit Log | Admin",
  description: "Audit trail of system actions, fare changes, and user operations",
};

const auditMock = [
  { id: "log-1", actor: "Eduardo Santos (Admin)", action: "Updated base fare from ₱12.00 to ₱13.00", timestamp: "2026-11-24 16:30", ip: "192.168.1.15" },
  { id: "log-2", actor: "Maria Clara (Operator)", action: "Approved CV count override on Trip #TRIP-801", timestamp: "2026-11-24 15:45", ip: "192.168.1.22" },
  { id: "log-3", actor: "System Worker", action: "Discrepancy alert raised for Vehicle NDB-1024", timestamp: "2026-11-24 14:10", ip: "localhost" },
  { id: "log-4", actor: "Eduardo Santos (Admin)", action: "Added new vehicle ABC-5678 to fleet", timestamp: "2026-11-24 11:20", ip: "192.168.1.15" },
];

export default function AuditLogPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Audit Trail</h1>
        <p className="text-sm text-muted-foreground">
          Immutable audit record of user modifications, overrides, and administrative actions
        </p>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {auditMock.map((log) => (
                <tr key={log.id} className="hover:bg-muted/30 transition">
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">{log.actor}</td>
                  <td className="px-4 py-3">{log.action}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{log.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
