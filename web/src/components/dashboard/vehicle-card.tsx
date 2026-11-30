import React from "react";
import Link from "next/link";
import { Bus, Users, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export interface VehicleCardProps {
  id: string;
  plateNumber: string;
  model: string;
  occupancy: number;
  capacity: number;
  route: string;
  status: "in-transit" | "idle" | "warning";
}

export function VehicleCard({
  id,
  plateNumber,
  model,
  occupancy,
  capacity,
  route,
  status,
}: VehicleCardProps) {
  const loadPercentage = Math.round((occupancy / capacity) * 100);

  return (
    <div className="p-4 border rounded-xl bg-card shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-primary/10 text-primary rounded-lg">
            <Bus className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-sm">{plateNumber}</h4>
            <p className="text-xs text-muted-foreground">{model}</p>
          </div>
        </div>
        <Badge
          variant={
            status === "in-transit"
              ? "default"
              : status === "warning"
              ? "destructive"
              : "secondary"
          }
        >
          {status}
        </Badge>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <MapPin className="w-3.5 h-3.5 text-primary" />
        <span className="truncate">{route}</span>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground flex items-center gap-1">
            <Users className="w-3 h-3" /> Occupancy
          </span>
          <span className="font-medium">
            {occupancy} / {capacity} ({loadPercentage}%)
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full ${
              loadPercentage >= 90
                ? "bg-rose-500"
                : loadPercentage >= 75
                ? "bg-amber-500"
                : "bg-primary"
            }`}
            style={{ width: `${Math.min(loadPercentage, 100)}%` }}
          />
        </div>
      </div>

      <div className="pt-1 text-right">
        <Link
          href={`/vehicles/${id}`}
          className="text-xs font-semibold text-primary hover:underline"
        >
          View Telemetry &rarr;
        </Link>
      </div>
    </div>
  );
}
