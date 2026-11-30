import React from "react";
import Link from "next/link";
import { Route, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const mockActiveTrips = [
  { id: "trip-801", vehicle: "NDB-1024", route: "Cubao - Antipolo", occupancy: 24, capacity: 30, started: "15m ago" },
  { id: "trip-802", vehicle: "ABC-5678", route: "EDSA Carousel (N)", occupancy: 18, capacity: 26, started: "28m ago" },
  { id: "trip-803", vehicle: "NCR-3421", route: "Cubao - Antipolo", occupancy: 27, capacity: 28, started: "42m ago" },
];

export function ActiveTrips() {
  return (
    <div className="p-4 border rounded-xl bg-card shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Route className="w-4 h-4 text-primary" /> Active Trips ({mockActiveTrips.length})
        </h3>
        <Link href="/trips" className="text-xs text-primary hover:underline">
          View all
        </Link>
      </div>

      <div className="divide-y text-xs">
        {mockActiveTrips.map((trip) => (
          <div key={trip.id} className="py-2.5 flex items-center justify-between">
            <div className="space-y-0.5">
              <div className="font-medium flex items-center gap-1.5">
                <span className="font-mono text-primary">{trip.id.toUpperCase()}</span>
                <span>•</span>
                <span>{trip.vehicle}</span>
              </div>
              <div className="text-muted-foreground">{trip.route}</div>
            </div>
            <div className="text-right">
              <Badge variant="secondary" className="text-[10px]">
                {trip.occupancy}/{trip.capacity} pax
              </Badge>
              <div className="text-[10px] text-muted-foreground mt-0.5">{trip.started}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
