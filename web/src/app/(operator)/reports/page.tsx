import type { Metadata } from "next";
import { Download, FileText, Calendar, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Reports",
  description: "Generate and export ridership, compliance, and revenue reports",
};

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Compliance & Analytics Reports</h1>
          <p className="text-sm text-muted-foreground">
            Export ridership summaries, LTFRB compliance data, and discrepancy logs
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Calendar className="w-4 h-4 mr-2" /> Date Range
          </Button>
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 mr-2" /> Route Filter
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-3">
          <div className="p-3 bg-primary/10 text-primary w-fit rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="font-semibold text-lg">Daily Ridership Report</h2>
          <p className="text-xs text-muted-foreground">
            Complete passenger volume breakdown by route, peak hours, and vehicle fleet.
          </p>
          <Button size="sm" variant="outline" className="w-full">
            <Download className="w-4 h-4 mr-2" /> Export CSV / PDF
          </Button>
        </div>

        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-3">
          <div className="p-3 bg-amber-500/10 text-amber-600 w-fit rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="font-semibold text-lg">Discrepancy Audit Log</h2>
          <p className="text-xs text-muted-foreground">
            List of all manual vs CV passenger count discrepancies and conductor flags.
          </p>
          <Button size="sm" variant="outline" className="w-full">
            <Download className="w-4 h-4 mr-2" /> Export CSV / PDF
          </Button>
        </div>

        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-3">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 w-fit rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="font-semibold text-lg">Revenue Estimation Audit</h2>
          <p className="text-xs text-muted-foreground">
            Calculated fare estimates, passenger distance traveled, and cash collection ledger.
          </p>
          <Button size="sm" variant="outline" className="w-full">
            <Download className="w-4 h-4 mr-2" /> Export CSV / PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
