import type { Metadata } from "next";
import { RevenueChart } from "@/components/charts/revenue-chart";
import { StatCard } from "@/components/dashboard/stat-card";
import { PhilippinePeso, TrendingUp, CreditCard, Ticket } from "lucide-react";

export const metadata: Metadata = {
  title: "Revenue Estimation",
  description: "Fare calculation, revenue estimation, and payment tracking",
};

export default function RevenuePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Revenue Estimation & Fare Tracking</h1>
        <p className="text-sm text-muted-foreground">
          Financial estimates calculated from passenger travel distance and fare matrix
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Today's Revenue"
          value="₱72,300"
          description="Projected: ₱75,000"
          icon={<PhilippinePeso className="w-5 h-5 text-violet-600" />}
          trend={{ value: "+8.1% vs last week", positive: true }}
        />
        <StatCard
          title="Average Fare / Pax"
          value="₱15.20"
          description="Base fare: ₱13.00 + ₱1.80/km"
          icon={<Ticket className="w-5 h-5 text-blue-600" />}
        />
        <StatCard
          title="Cash Collection"
          value="₱58,450"
          description="80.8% of total volume"
          icon={<CreditCard className="w-5 h-5 text-emerald-600" />}
        />
        <StatCard
          title="Discrepancy Loss Risk"
          value="₱1,420"
          description="Unverified passenger boardings"
          icon={<TrendingUp className="w-5 h-5 text-rose-600" />}
        />
      </div>

      <div className="p-5 border rounded-xl bg-card shadow-sm space-y-4">
        <h2 className="text-base font-semibold">Revenue Trends by Route</h2>
        <RevenueChart />
      </div>
    </div>
  );
}
