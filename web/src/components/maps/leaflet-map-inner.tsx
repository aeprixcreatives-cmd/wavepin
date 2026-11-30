"use client";

import React from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { VehicleMarkerData } from "./vehicle-marker";

interface LeafletMapInnerProps {
  vehicles: VehicleMarkerData[];
  waypoints: [number, number][];
}

function createVehicleIcon(vehicle: VehicleMarkerData) {
  const isNearCapacity = vehicle.capacity > 0 && vehicle.occupancy / vehicle.capacity >= 0.85;
  const badgeBg = isNearCapacity ? "#e11d48" : "#2563eb";
  const safePlate = vehicle.plateNumber.replace(/[<>&"']/g, "");

  return L.divIcon({
    className: "pasahero-vehicle-pin",
    html: `<div style="display:inline-flex;align-items:center;gap:4px;background:#0f172a;color:#fff;padding:4px 8px;border-radius:9999px;border:2px solid ${badgeBg};font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.4);">
      <span>${safePlate}</span>
      <span style="background:${badgeBg};padding:1px 6px;border-radius:9999px;font-size:10px;">${vehicle.occupancy}/${vehicle.capacity}</span>
    </div>`,
    iconSize: [110, 28],
    iconAnchor: [55, 14],
  });
}

export default function LeafletMapInner({ vehicles, waypoints }: LeafletMapInnerProps) {
  const defaultCenter: [number, number] =
    vehicles.length > 0 ? [vehicles[0].lat, vehicles[0].lng] : [14.6205, 121.0532];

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

      {waypoints.length > 1 && (
        <Polyline positions={waypoints} pathOptions={{ color: "#2563eb", weight: 4, opacity: 0.7 }} />
      )}

      {vehicles.map((vehicle) => (
        <Marker
          key={vehicle.id}
          position={[vehicle.lat, vehicle.lng]}
          icon={createVehicleIcon(vehicle)}
        >
          <Popup>
            <div className="text-xs space-y-1">
              <div className="font-bold text-sm">{vehicle.plateNumber}</div>
              <div>Route: {vehicle.route}</div>
              <div>
                Occupancy: <strong>{vehicle.occupancy} / {vehicle.capacity}</strong>
              </div>
              <div className="text-gray-500">
                GPS: {vehicle.lat.toFixed(5)}, {vehicle.lng.toFixed(5)}
              </div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
