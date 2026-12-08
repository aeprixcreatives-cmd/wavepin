"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Route } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { useWavepinStore } from "@/stores/demoStore";

interface ActiveTripItem {
  id: string;
  vehicle: string;
  route: string;
  occupancy: number;
  capacity: number;
  started: string;
}

export function ActiveTrips() {
  const demoTrips = useWavepinStore((s) => s.trips);
  const demoVehicles = useWavepinStore((s) => s.vehicles);
  const demoRoutes = useWavepinStore((s) => s.routes);

  const [isDemo, setIsDemo] = useState(true);
  const [liveTrips, setLiveTrips] = useState<ActiveTripItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const demoFlag = localStorage.getItem("wavepin_demo_mode") === "1";
    setIsDemo(demoFlag);
    if (demoFlag) return;

    setLoading(true);
    const subscribedTrips = new Set<string>();
    const socket = getSocket();

    const fetchActiveTrips = async () => {
      try {
        const res = await api.get("/trips/active");
        const rawTrips = res.data?.data?.trips || [];
        const mapped: ActiveTripItem[] = rawTrips.map((t: any) => {
          if (t?.id && !subscribedTrips.has(t.id)) {
            subscribedTrips.add(t.id);
            socket.emit("subscribe:trip", t.id);
          }
          return {
            id: t.id,
            vehicle: t.vehicle?.plateNumber || t.vehicleId?.slice(0, 8) || "Vehicle",
            route: t.route?.name || t.route?.code || "Active Route",
            occupancy: Math.max(0, (t.totalBoarded || 0) - (t.totalAlighted || 0)),
            capacity: t.vehicle?.capacity || 30,
            started: t.startTime
              ? new Date(t.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "Active",
          };
        });
        setLiveTrips(mapped);
      } catch {
        setIsDemo(true);
      } finally {
        setLoading(false);
      }
    };

    fetchActiveTrips();

    const handlePassengerUpdate = (payload: any) => {
      setLiveTrips((prev) =>
        prev.map((t) =>
          t.id === payload.tripId ? { ...t, occupancy: payload.currentCount ?? t.occupancy } : t
        )
      );
    };

    socket.on("trip:started", fetchActiveTrips);
    socket.on("trip:ended", fetchActiveTrips);
    socket.on("passenger:update", handlePassengerUpdate);

    return () => {
      socket.off("trip:started", fetchActiveTrips);
      socket.off("trip:ended", fetchActiveTrips);
      socket.off("passenger:update", handlePassengerUpdate);
      subscribedTrips.forEach((tripId) => socket.emit("unsubscribe:trip", tripId));
    };
  }, []);

  const trips: ActiveTripItem[] = isDemo
    ? demoTrips
        .filter((t) => t.status === "IN_PROGRESS")
        .map((t) => {
          const v = demoVehicles.find((veh) => veh.id === t.vehicleId);
          const r = demoRoutes.find((rt) => rt.id === t.routeId);
          return {
            id: t.id,
            vehicle: v?.plateNumber || "Vehicle",
            route: r?.name || "Active Route",
            occupancy: Math.max(0, t.totalBoarded - t.totalAlighted),
            capacity: v?.capacity || 23,
            started: new Date(t.startTime).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
          };
        })
    : liveTrips;

  return (
    <div className="p-4 border rounded-xl bg-card shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Route className="w-4 h-4 text-primary" /> Active Trips ({trips.length})
        </h3>
        <Link href="/trips" className="text-xs text-primary hover:underline font-medium">
          View all
        </Link>
      </div>

      {loading ? (
        <div className="py-4 text-xs text-muted-foreground text-center">Loading active trips...</div>
      ) : trips.length === 0 ? (
        <div className="py-4 text-xs text-muted-foreground text-center">
          No active trips right now.
        </div>
      ) : (
        <div className="divide-y text-xs">
          {trips.map((trip) => {
            const overloaded = trip.occupancy > trip.capacity;
            return (
              <Link
                key={trip.id}
                href={`/trips/${trip.id}`}
                className="py-2.5 flex items-center justify-between hover:bg-muted/40 rounded px-1.5 transition"
              >
                <div className="space-y-0.5 pr-2">
                  <div className="font-medium flex items-center gap-1.5">
                    <span className="font-mono text-primary">{trip.id.toUpperCase()}</span>
                    <span>•</span>
                    <span>{trip.vehicle}</span>
                  </div>
                  <div className="text-muted-foreground line-clamp-1">{trip.route}</div>
                </div>
                <div className="text-right shrink-0">
                  <Badge
                    variant={overloaded ? "destructive" : "secondary"}
                    className="text-[10px]"
                  >
                    {trip.occupancy}/{trip.capacity} pax
                  </Badge>
                  <div className="text-[10px] text-muted-foreground mt-0.5">{trip.started}</div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
