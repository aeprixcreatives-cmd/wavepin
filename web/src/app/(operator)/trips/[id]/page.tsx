import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin, Users, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TripTimeline } from "@/components/trips/trip-timeline";
import { PassengerChart } from "@/components/trips/passenger-chart";
import { TripSummary } from "@/components/trips/trip-summary";

export const metadata: Metadata = {
  title: "Trip Details",
  description: "Dual-validation comparison, timeline, and stop events",
};

export default function TripDetailPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/trips">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Trips
          </Button>
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">Trip #{params.id.toUpperCase()}</h1>
            <Badge variant="default">Active</Badge>
          </div>
          <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
            <MapPin className="w-4 h-4" /> Cubao Terminal to Antipolo Cathedral • Vehicle: NDB-1024
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="p-5 border rounded-xl bg-card shadow-sm space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" /> Passenger Validation (Manual Conductor vs YOLOv8 CV)
            </h2>
            <PassengerChart />
          </div>

          <div className="p-5 border rounded-xl bg-card shadow-sm space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" /> Stop Events & Timeline
            </h2>
            <TripTimeline />
          </div>
        </div>

        <div className="space-y-6">
          <TripSummary />

          <div className="p-5 border rounded-xl bg-card shadow-sm space-y-3">
            <h2 className="text-base font-semibold flex items-center gap-2 text-amber-600">
              <AlertTriangle className="w-4 h-4" /> Discrepancy Alert
            </h2>
            <p className="text-xs text-muted-foreground">
              At Stop 3 (Masinag), Conductor logged 6 boardings, while CV counted 8 boardings (+2 discrepancy).
            </p>
            <div className="pt-2 flex gap-2">
              <Button size="sm" variant="default" className="text-xs">
                Accept CV Count
              </Button>
              <Button size="sm" variant="outline" className="text-xs">
                Keep Conductor Count
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
