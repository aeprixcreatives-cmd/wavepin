import type { Metadata } from "next";
import { Map, Plus, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Routes Management | Admin",
  description: "Define transit routes, official stops, and geofences",
};

export default function RoutesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Route Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage transit route waypoints, designated bus stops, and geofence radii
          </p>
        </div>
        <Button size="sm">
          <Plus className="w-4 h-4 mr-2" /> Add New Route
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Map className="w-5 h-5 text-primary" />
              <span className="font-semibold">Route 4: Cubao - Antipolo</span>
            </div>
            <Badge variant="default">Active</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Total Distance: 18.4 km • Est. Travel Time: 55 mins • 12 Designated Stops
          </p>
          <div className="space-y-2 text-xs border-t pt-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              <span>Cubao Aurora Terminal (Origin)</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Katipunan Junction</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Masinag Junction</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>Antipolo Cathedral (Destination)</span>
            </div>
          </div>
          <Button variant="outline" size="sm" className="w-full">
            Edit Waypoints & Stops
          </Button>
        </div>

        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Map className="w-5 h-5 text-primary" />
              <span className="font-semibold">Route 1: EDSA Carousel (Northbound)</span>
            </div>
            <Badge variant="default">Active</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Total Distance: 28.1 km • Est. Travel Time: 70 mins • 21 Designated Stops
          </p>
          <div className="space-y-2 text-xs border-t pt-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              <span>PITX Terminal (Origin)</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Ayala Station</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Cubao Farmers</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>Monumento (Destination)</span>
            </div>
          </div>
          <Button variant="outline" size="sm" className="w-full">
            Edit Waypoints & Stops
          </Button>
        </div>
      </div>
    </div>
  );
}
