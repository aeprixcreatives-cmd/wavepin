"use client";

import React, { useEffect, useState } from "react";
import { Bus, Users, AlertTriangle, PhilippinePeso } from "lucide-react";
import { StatCard } from "./stat-card";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";

export function DashboardStats() {
  const [stats, setStats] = useState({
    activeVehicles: 0,
    totalVehicles: 0,
    totalPassengers: 0,
    openAlerts: 0,
    totalRevenue: 0,
    tripCount: 0,
  });

  useEffect(() => {
    const subscribedTrips = new Set<string>();
    const socket = getSocket();

    const fetchStats = async () => {
      try {
        const [vehiclesRes, activeTripsRes, revRes, ridRes, alertsRes] = await Promise.all([
          api.get("/vehicles").catch(() => ({ data: { data: [], pagination: { total: 0 } } })),
          api.get("/trips/active").catch(() => ({ data: { data: { trips: [] } } })),
          api.get("/analytics/revenue").catch(() => ({ data: { data: {} } })),
          api.get("/analytics/ridership").catch(() => ({ data: { data: {} } })),
          api.get("/discrepancies?status=OPEN").catch(() => ({ data: { data: [], pagination: { total: 0 } } })),
        ]);

        const vehicles = vehiclesRes.data?.data || [];
        const totalVehicles = vehiclesRes.data?.pagination?.total ?? vehicles.length;
        const activeTrips = activeTripsRes.data?.data?.trips || [];
        const revData = revRes.data?.data || {};
        const ridData = ridRes.data?.data || {};
        const alertsList = alertsRes.data?.data || [];
        const openAlerts =
          alertsRes.data?.pagination?.total ??
          (Array.isArray(alertsList) ? alertsList.length : 0);

        activeTrips.forEach((t: any) => {
          if (t?.id && !subscribedTrips.has(t.id)) {
            subscribedTrips.add(t.id);
            socket.emit("subscribe:trip", t.id);
          }
        });

        setStats({
          activeVehicles: activeTrips.length,
          totalVehicles,
          totalPassengers: ridData.totalPassengers || 0,
          openAlerts,
          totalRevenue: revData.totalRevenue || 0,
          tripCount: revData.tripCount || 0,
        });
      } catch {
        // Ignore transient network errors
      }
    };

    fetchStats();
    socket.emit("join:room", "monitoring:alerts");

    const refresh = () => fetchStats();
    socket.on("trip:started", refresh);
    socket.on("trip:ended", refresh);
    socket.on("passenger:update", refresh);
    socket.on("fare:collected", refresh);
    socket.on("discrepancy:alert", refresh);

    return () => {
      socket.off("trip:started", refresh);
      socket.off("trip:ended", refresh);
      socket.off("passenger:update", refresh);
      socket.off("fare:collected", refresh);
      socket.off("discrepancy:alert", refresh);
      subscribedTrips.forEach((tripId) => socket.emit("unsubscribe:trip", tripId));
    };
  }, []);

  const fleetPct =
    stats.totalVehicles > 0
      ? Math.round((stats.activeVehicles / stats.totalVehicles) * 100)
      : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="Active Vehicles"
        value={`${stats.activeVehicles} / ${stats.totalVehicles}`}
        description={`${fleetPct}% fleet in operation`}
        icon={<Bus className="w-5 h-5 text-blue-600" />}
      />
      <StatCard
        title="Passengers Recorded"
        value={stats.totalPassengers.toLocaleString()}
        description={`Across ${stats.tripCount} trip(s)`}
        icon={<Users className="w-5 h-5 text-emerald-600" />}
      />
      <StatCard
        title="Discrepancy Alerts"
        value={String(stats.openAlerts)}
        description="Open alerts for review"
        icon={<AlertTriangle className="w-5 h-5 text-amber-600" />}
      />
      <StatCard
        title="Estimated Revenue"
        value={`₱${stats.totalRevenue.toLocaleString()}`}
        description={`From ${stats.tripCount} trip(s)`}
        icon={<PhilippinePeso className="w-5 h-5 text-violet-600" />}
      />
    </div>
  );
}
