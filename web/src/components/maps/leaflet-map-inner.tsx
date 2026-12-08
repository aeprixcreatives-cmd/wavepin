"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, Polyline, CircleMarker, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { VehicleMarkerData } from "./vehicle-marker";

export interface RouteLineData {
  id: string;
  code: string;
  name: string;
  color: string;
  points: [number, number][];
}

interface LeafletMapInnerProps {
  vehicles: VehicleMarkerData[];
  routeLines: RouteLineData[];
  selectedVehicleId?: string;
}

function createVehicleIcon(vehicle: VehicleMarkerData) {
  const ratio = vehicle.capacity > 0 ? vehicle.occupancy / vehicle.capacity : 0;
  const isOverloaded = vehicle.occupancy > vehicle.capacity;
  const isNearCapacity = ratio >= 0.85;
  const badgeColor = isOverloaded
    ? "#e11d48"
    : isNearCapacity
    ? "#f59e0b"
    : vehicle.status === "ONLINE"
    ? "#10b981"
    : "#64748b";
  const safePlate = vehicle.plateNumber.replace(/[<>&"']/g, "");

  return L.divIcon({
    className: "wavepin-vehicle-pin",
    html: `<div style="display:inline-flex;align-items:center;gap:5px;background:#09090b;color:#fff;padding:4px 9px;border-radius:9999px;border:2px solid ${badgeColor};font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.45);">
      <span style="width:7px;height:7px;border-radius:9999px;background:${badgeColor};display:inline-block;"></span>
      <span>${safePlate}</span>
      <span style="background:${badgeColor};color:${isNearCapacity && !isOverloaded ? "#09090b" : "#fff"};padding:1px 6px;border-radius:9999px;font-size:10px;font-weight:800;">${vehicle.occupancy}/${vehicle.capacity}</span>
    </div>`,
    iconSize: [122, 30],
    iconAnchor: [61, 15],
  });
}

function MapViewportController({
  vehicles,
  selectedVehicleId,
}: {
  vehicles: VehicleMarkerData[];
  selectedVehicleId?: string;
}) {
  const map = useMap();
  const hasFittedRef = useRef(false);

  useEffect(() => {
    if (vehicles.length === 0) return;

    if (selectedVehicleId) {
      const target = vehicles.find((v) => v.id === selectedVehicleId);
      if (target) {
        map.setView([target.lat, target.lng], 14, { animate: true });
        hasFittedRef.current = true;
        return;
      }
    }

    if (!hasFittedRef.current) {
      const bounds = L.latLngBounds(vehicles.map((v) => [v.lat, v.lng]));
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [58, 58], maxZoom: 12 });
        hasFittedRef.current = true;
      }
    }
  }, [vehicles, selectedVehicleId, map]);

  return null;
}

export default function LeafletMapInner({
  vehicles,
  routeLines,
  selectedVehicleId,
}: LeafletMapInnerProps) {
  const defaultCenter: [number, number] =
    vehicles.length > 0 ? [vehicles[0].lat, vehicles[0].lng] : [14.6205, 121.03];

  return (
    <MapContainer
      center={defaultCenter}
      zoom={12}
      style={{ width: "100%", height: "100%" }}
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <MapViewportController vehicles={vehicles} selectedVehicleId={selectedVehicleId} />

      {routeLines.map((line) => (
        <React.Fragment key={line.id}>
          {line.points.length > 1 && (
            <Polyline
              positions={line.points}
              pathOptions={{ color: line.color, weight: 4, opacity: 0.72, dashArray: "6 4" }}
            />
          )}
          {line.points.map((pt, idx) => (
            <CircleMarker
              key={`${line.id}-stop-${idx}`}
              center={pt}
              radius={4}
              pathOptions={{ color: "#09090b", fillColor: line.color, fillOpacity: 1, weight: 1.5 }}
            />
          ))}
        </React.Fragment>
      ))}

      {vehicles.map((vehicle) => (
        <Marker
          key={vehicle.id}
          position={[vehicle.lat, vehicle.lng]}
          icon={createVehicleIcon(vehicle)}
        >
          <Popup>
            <div className="text-xs space-y-1 min-w-[170px]">
              <div className="font-bold text-sm flex items-center justify-between">
                <span>{vehicle.plateNumber}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  {vehicle.speed ?? 0} km/h
                </span>
              </div>
              <div className="text-gray-600">{vehicle.route}</div>
              <div>
                Occupancy:{" "}
                <strong className={vehicle.occupancy > vehicle.capacity ? "text-rose-600" : ""}>
                  {vehicle.occupancy} / {vehicle.capacity}
                  {vehicle.occupancy > vehicle.capacity ? " (OVERLOAD)" : ""}
                </strong>
              </div>
              <div className="text-gray-500 text-[11px]">
                GPS: {vehicle.lat.toFixed(5)}, {vehicle.lng.toFixed(5)}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
