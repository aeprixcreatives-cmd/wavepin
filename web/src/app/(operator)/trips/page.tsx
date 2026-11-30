import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Filter, Calendar, MapPin } from "lucide-react";

export const metadata: Metadata = {
  title: "Trips",
  description: "Monitor active and historical transit trips",
};

const tripsMock = [
  { id: "trip-801", vehicle: "NDB-1024", route: "Cubao - Antipolo", startTime: "08:15 AM", passengerCount: 42, discrepancy: 1, status: "in-progress" },
  { id: "trip-802", vehicle: "ABC-5678", route: "EDSA Carousel (North)", startTime: "08:30 AM", passengerCount: 68, discrepancy: 0, status: "in-progress" },
  { id: "trip-800", vehicle: "XYZ-9012", route: "Quiapo - Commonwealth", startTime: "07:00 AM", passengerCount: 95, discrepancy: 2, status: "completed" },
  { id: "trip-799", vehicle: "NCR-3421", route: "Alabang - Lawton", startTime: "06:45 AM", passengerCount: 110, discrepancy: 4, status: "completed" },
];

export default function TripsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trip Monitoring</h1>
          <p className="text-sm text-muted-foreground">
            Audit dual-validated passenger counts, route histories, and active trips
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Calendar className="w-4 h-4 mr-2" /> Select Date
          </Button>
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 mr-2" /> Filter
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="p-4 border-b flex items-center justify-between">
          <input
            type="search"
            placeholder="Search trip ID, route, or plate..."
            className="w-full max-w-sm px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Trip ID</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Start Time</th>
                <th className="px-4 py-3">Passengers</th>
                <th className="px-4 py-3">Discrepancy</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {tripsMock.map((trip) => (
                <tr key={trip.id} className="hover:bg-muted/30 transition">
                  <td className="px-4 py-3 font-mono font-medium text-primary">
                    {trip.id.toUpperCase()}
                  </td>
                  <td className="px-4 py-3 font-medium">{trip.vehicle}</td>
                  <td className="px-4 py-3 text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>{trip.route}</span>
                  </td>
                  <td className="px-4 py-3">{trip.startTime}</td>
                  <td className="px-4 py-3">{trip.passengerCount} pax</td>
                  <td className="px-4 py-3">
                    {trip.discrepancy > 0 ? (
                      <span className="text-amber-600 font-semibold">{trip.discrepancy} flags</span>
                    ) : (
                      <span className="text-emerald-600">Clean</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {trip.status === "in-progress" ? (
                      <Badge variant="default">In Progress</Badge>
                    ) : (
                      <Badge variant="secondary">Completed</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/trips/${trip.id}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      View Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
