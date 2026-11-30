import type { Metadata } from "next";
import { DashboardStats } from "@/components/dashboard/dashboard-stats";
import { ActiveTrips } from "@/components/dashboard/active-trips";
import { AlertFeed } from "@/components/dashboard/alert-feed";
import { RidershipChart } from "@/components/charts/ridership-chart";
import { VehicleMap } from "@/components/maps/vehicle-map";

export const metadata: Metadata = {
  title: "Operator Dashboard",
  description: "Real-time fleet monitoring and passenger occupancy metrics",
};

export default function OperatorDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Operator Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Dual-validated passenger monitoring, live GPS telemetry, and alert status
          </p>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <DashboardStats />

      {/* Main Grid: Map & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="p-4 rounded-xl border bg-card shadow-sm">
            <h2 className="text-lg font-semibold mb-3">Live Fleet Overview</h2>
            <div className="h-[380px] w-full rounded-lg overflow-hidden border">
              <VehicleMap />
            </div>
          </div>
          <div className="p-4 rounded-xl border bg-card shadow-sm">
            <h2 className="text-lg font-semibold mb-3">Ridership Trends (Manual vs CV)</h2>
            <RidershipChart />
          </div>
        </div>

        {/* Side Panels: Active Trips & Alerts */}
        <div className="space-y-6">
          <ActiveTrips />
          <AlertFeed />
        </div>
      </div>
    </div>
  );
}
