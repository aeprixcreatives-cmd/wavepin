import type { Metadata } from "next";
import Link from "next/link";
import { Bus, Plus, Filter } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Vehicles",
  description: "Fleet vehicle management and telemetry status",
};

const vehiclesMock = [
  { id: "v-01", plateNumber: "NDB-1024", model: "Hino Poncho", capacity: 30, currentTrip: "TRIP-801", occupancy: 24, status: "in-transit" },
  { id: "v-02", plateNumber: "ABC-5678", model: "ISUZU QKR77", capacity: 26, currentTrip: "TRIP-802", occupancy: 18, status: "in-transit" },
  { id: "v-03", plateNumber: "XYZ-9012", model: "Foton Toano", capacity: 22, currentTrip: null, occupancy: 0, status: "idle" },
  { id: "v-04", plateNumber: "NCR-3421", model: "Hyundai County", capacity: 28, currentTrip: "TRIP-803", occupancy: 27, status: "warning" },
];

export default function VehiclesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Vehicles Fleet</h1>
          <p className="text-sm text-muted-foreground">
            Monitor registered vehicles, hardware sensors, and live occupancy
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 mr-2" /> Filter
          </Button>
          <Button size="sm">
            <Plus className="w-4 h-4 mr-2" /> Register Vehicle
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="p-4 border-b">
          <input
            type="search"
            placeholder="Search by plate number, model, or trip..."
            className="w-full max-w-sm px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Model</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3">Current Trip</th>
                <th className="px-4 py-3">Current Occupancy</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {vehiclesMock.map((v) => (
                <tr key={v.id} className="hover:bg-muted/30 transition">
                  <td className="px-4 py-3 font-medium flex items-center gap-2">
                    <Bus className="w-4 h-4 text-primary" />
                    <span>{v.plateNumber}</span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{v.model}</td>
                  <td className="px-4 py-3">{v.capacity} seats</td>
                  <td className="px-4 py-3">
                    {v.currentTrip ? (
                      <span className="font-mono text-xs text-primary">{v.currentTrip}</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">None</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-muted rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full ${
                            v.occupancy / v.capacity > 0.9 ? "bg-rose-500" : "bg-primary"
                          }`}
                          style={{ width: `${(v.occupancy / v.capacity) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs">
                        {v.occupancy}/{v.capacity}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {v.status === "in-transit" && <Badge variant="default">In Transit</Badge>}
                    {v.status === "idle" && <Badge variant="secondary">Idle</Badge>}
                    {v.status === "warning" && <Badge variant="destructive">Near Capacity</Badge>}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/vehicles/${v.id}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      View Details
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
