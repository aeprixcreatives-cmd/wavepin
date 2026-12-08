"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Play, Pause } from "lucide-react";
import { VehicleMarker, VehicleMarkerData } from "./vehicle-marker";
import type { RouteLineData } from "./leaflet-map-inner";
import { api } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { useWavepinStore } from "@/stores/demoStore";

const LeafletMapInner = dynamic(() => import("./leaflet-map-inner"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-muted/40 text-muted-foreground text-sm">
      Loading Wavepin fleet map...
    </div>
  ),
});

const ROUTE_COLORS = ["#10b981", "#0ea5e9", "#8b5cf6", "#f59e0b"];

interface VehicleMapProps {
  height?: string | number;
  showControls?: boolean;
  selectedVehicleId?: string;
  className?: string;
}

export function VehicleMap({
  height = "100%",
  showControls = false,
  selectedVehicleId,
  className,
}: VehicleMapProps) {
  const demoVehicles = useWavepinStore((s) => s.vehicles);
  const demoRoutes = useWavepinStore((s) => s.routes);
  const demoTrips = useWavepinStore((s) => s.trips);
  const gpsSimRunning = useWavepinStore((s) => s.gpsSimRunning);
  const setGpsSimRunning = useWavepinStore((s) => s.setGpsSimRunning);
  const tickGpsSimulation = useWavepinStore((s) => s.tickGpsSimulation);

  const [isDemo, setIsDemo] = useState(true);
  const [focusedVehicleId, setFocusedVehicleId] = useState<string | undefined>(selectedVehicleId);
  const [liveVehicles, setLiveVehicles] = useState<VehicleMarkerData[]>([]);
  const [liveRoutes, setLiveRoutes] = useState<RouteLineData[]>([]);

  useEffect(() => {
    setFocusedVehicleId(selectedVehicleId);
  }, [selectedVehicleId]);

  useEffect(() => {
    const demoFlag = localStorage.getItem("wavepin_demo_mode") === "1";
    setIsDemo(demoFlag);
    if (demoFlag) return;

    const subscribedVehicles = new Set<string>();
    const subscribedTrips = new Set<string>();
    const socket = getSocket();

    const fetchAll = async () => {
      try {
        const [vehiclesRes, tripsRes, routesRes] = await Promise.all([
          api.get("/vehicles"),
          api.get("/trips/active").catch(() => ({ data: { data: { trips: [] } } })),
          api.get("/routes").catch(() => ({ data: { data: [] } })),
        ]);
        const rawVehicles = vehiclesRes.data?.data || [];
        const activeTrips = tripsRes.data?.data?.trips || [];
        const rawRoutes = routesRes.data?.data || [];

        const mappedRoutes: RouteLineData[] = rawRoutes.map((r: any, idx: number) => ({
          id: r.id,
          code: r.code,
          name: r.name,
          color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
          points: Array.isArray(r.stops)
            ? r.stops.map((st: any) => [Number(st.lat), Number(st.lng)] as [number, number])
            : [],
        }));
        setLiveRoutes(mappedRoutes);

        const mapped: VehicleMarkerData[] = rawVehicles.map((v: any) => {
          const activeTrip = activeTrips.find((t: any) => t.vehicleId === v.id);
          if (v?.id && !subscribedVehicles.has(v.id)) {
            subscribedVehicles.add(v.id);
            socket.emit("subscribe:vehicle", v.id);
          }
          if (activeTrip?.id && !subscribedTrips.has(activeTrip.id)) {
            subscribedTrips.add(activeTrip.id);
            socket.emit("subscribe:trip", activeTrip.id);
          }
          return {
            id: v.id,
            plateNumber: v.plateNumber,
            lat: v.currentLat ?? 14.6205,
            lng: v.currentLng ?? 121.0532,
            occupancy: activeTrip
              ? Math.max(0, (activeTrip.totalBoarded || 0) - (activeTrip.totalAlighted || 0))
              : 0,
            capacity: v.capacity || 30,
            route: activeTrip?.route?.name || v.type || "Idle",
            status: activeTrip ? "ONLINE" : v.isActive ? "IDLE" : "OFFLINE",
          };
        });
        setLiveVehicles(
          selectedVehicleId ? mapped.filter((v) => v.id === selectedVehicleId) : mapped
        );
      } catch {
        setIsDemo(true);
      }
    };

    fetchAll();

    const handleLocation = (payload: any) => {
      setLiveVehicles((prev) =>
        prev.map((v) =>
          v.id === payload.vehicleId
            ? { ...v, lat: payload.latitude ?? v.lat, lng: payload.longitude ?? v.lng }
            : v
        )
      );
    };
    const handlePassenger = (payload: any) => {
      setLiveVehicles((prev) =>
        prev.map((v) =>
          v.id === payload.vehicleId
            ? { ...v, occupancy: payload.currentCount ?? v.occupancy }
            : v
        )
      );
    };

    socket.on("vehicle:location", handleLocation);
    socket.on("passenger:update", handlePassenger);
    socket.on("trip:started", fetchAll);
    socket.on("trip:ended", fetchAll);

    return () => {
      socket.off("vehicle:location", handleLocation);
      socket.off("passenger:update", handlePassenger);
      socket.off("trip:started", fetchAll);
      socket.off("trip:ended", fetchAll);
      subscribedVehicles.forEach((id) => socket.emit("unsubscribe:vehicle", id));
      subscribedTrips.forEach((id) => socket.emit("unsubscribe:trip", id));
    };
  }, [selectedVehicleId]);

  // Smooth GPS demo motion loop
  useEffect(() => {
    if (!isDemo || !gpsSimRunning) return;
    const timer = setInterval(() => {
      tickGpsSimulation();
    }, 2400);
    return () => clearInterval(timer);
  }, [isDemo, gpsSimRunning, tickGpsSimulation]);

  const demoMarkerVehicles: VehicleMarkerData[] = useMemo(() => {
    const list = demoVehicles.map((v) => {
      const route = demoRoutes.find((r) => r.id === v.routeId);
      const activeTrip = demoTrips.find(
        (t) => t.vehicleId === v.id && t.status === "IN_PROGRESS"
      );
      const occupancy = activeTrip
        ? Math.max(0, activeTrip.totalBoarded - activeTrip.totalAlighted)
        : 0;
      return {
        id: v.id,
        plateNumber: v.plateNumber,
        lat: v.lat,
        lng: v.lng,
        occupancy,
        capacity: v.capacity,
        route: route?.name || v.type,
        status: v.status,
        speed: v.speed,
      };
    });
    return selectedVehicleId ? list.filter((v) => v.id === selectedVehicleId) : list;
  }, [demoVehicles, demoRoutes, demoTrips, selectedVehicleId]);

  const demoRouteLines: RouteLineData[] = useMemo(
    () =>
      demoRoutes.map((r, idx) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
        points: r.stops.map((s) => [s.lat, s.lng] as [number, number]),
      })),
    [demoRoutes]
  );

  const vehicles = isDemo ? demoMarkerVehicles : liveVehicles;
  const routeLines = isDemo ? demoRouteLines : liveRoutes;

  return (
    <div
      className={`relative isolate z-0 w-full overflow-hidden rounded-lg border ${className ?? ""}`}
      style={{ height }}
    >
      <LeafletMapInner
        vehicles={vehicles}
        routeLines={routeLines}
        selectedVehicleId={focusedVehicleId}
      />

      {showControls && (
        <div className="pointer-events-none absolute top-3 right-3 z-[400] flex flex-col gap-2 max-w-xs">
          <div className="pointer-events-auto bg-background/95 text-foreground backdrop-blur px-3 py-2 rounded-lg border text-xs shadow-md flex items-center justify-between gap-3">
            <div>
              <span className="font-semibold">Wavepin Live Map</span> • {vehicles.length} Units
            </div>
            {isDemo && (
              <button
                type="button"
                onClick={() => setGpsSimRunning(!gpsSimRunning)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold hover:bg-emerald-500/25 transition"
              >
                {gpsSimRunning ? (
                  <>
                    <Pause className="w-3 h-3" /> Pause GPS
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" /> Play GPS
                  </>
                )}
              </button>
            )}
          </div>
          <div className="pointer-events-auto space-y-2 max-h-64 overflow-y-auto pr-0.5">
            {vehicles.map((vehicle) => (
              <VehicleMarker
                key={vehicle.id}
                vehicle={vehicle}
                selected={focusedVehicleId === vehicle.id}
                onClick={(v) => setFocusedVehicleId(v.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
