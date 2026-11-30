import React from "react";
import { Users, PhilippinePeso, Clock, AlertTriangle } from "lucide-react";

export function TripSummary() {
  return (
    <div className="p-5 border rounded-xl bg-card shadow-sm space-y-4">
      <h3 className="font-semibold text-sm">Trip Performance Summary</h3>
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-3 bg-muted rounded-lg space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Users className="w-3.5 h-3.5" /> Total Pax
          </div>
          <div className="text-lg font-bold">42 Boarded</div>
        </div>

        <div className="p-3 bg-muted rounded-lg space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <PhilippinePeso className="w-3.5 h-3.5" /> Fare Est.
          </div>
          <div className="text-lg font-bold">₱684.00</div>
        </div>

        <div className="p-3 bg-muted rounded-lg space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="w-3.5 h-3.5" /> Duration
          </div>
          <div className="text-lg font-bold">48 mins</div>
        </div>

        <div className="p-3 bg-muted rounded-lg space-y-1">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Discrepancy
          </div>
          <div className="text-lg font-bold text-amber-600">1 Flag (+2)</div>
        </div>
      </div>
    </div>
  );
}
