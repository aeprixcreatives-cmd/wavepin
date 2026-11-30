import type { Metadata } from "next";
import { PhilippinePeso, Save, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Fare Configuration | Admin",
  description: "Configure fare matrix, distance rates, and discount rules",
};

export default function FareConfigPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fare Matrix & Pricing Rules</h1>
          <p className="text-sm text-muted-foreground">
            LTFRB standard fare structure, distance-based calculation, and discount categories
          </p>
        </div>
        <Button size="sm">
          <Save className="w-4 h-4 mr-2" /> Save Changes
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 border rounded-xl bg-card shadow-sm space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <PhilippinePeso className="w-4 h-4 text-primary" /> Base Fare Parameters
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Base Fare (First 4 km)</label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-2 text-sm text-muted-foreground">₱</span>
                <input
                  type="number"
                  defaultValue="13.00"
                  step="0.50"
                  className="w-full pl-8 pr-3 py-2 border rounded-md text-sm bg-background"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">Per Succeeding Kilometer</label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-2 text-sm text-muted-foreground">₱</span>
                <input
                  type="number"
                  defaultValue="1.80"
                  step="0.10"
                  className="w-full pl-8 pr-3 py-2 border rounded-md text-sm bg-background"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">Base Distance Threshold (km)</label>
              <input
                type="number"
                defaultValue="4"
                className="w-full mt-1 px-3 py-2 border rounded-md text-sm bg-background"
              />
            </div>
          </div>
        </div>

        <div className="p-6 border rounded-xl bg-card shadow-sm space-y-4">
          <h2 className="text-base font-semibold">Special Discount Matrix</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Student Discount (%)</label>
              <input
                type="number"
                defaultValue="20"
                className="w-full mt-1 px-3 py-2 border rounded-md text-sm bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Senior Citizen Discount (%)</label>
              <input
                type="number"
                defaultValue="20"
                className="w-full mt-1 px-3 py-2 border rounded-md text-sm bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">PWD Discount (%)</label>
              <input
                type="number"
                defaultValue="20"
                className="w-full mt-1 px-3 py-2 border rounded-md text-sm bg-background"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
