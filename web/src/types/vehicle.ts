export type VehicleStatus = "active" | "idle" | "maintenance" | "offline";

export interface Vehicle {
  id: string;
  plateNumber: string;
  model: string;
  seatingCapacity: number;
  standingCapacity: number;
  status: VehicleStatus;
  currentTripId?: string | null;
  assignedDriverId?: string | null;
  assignedConductorId?: string | null;
  cvCameraStreamUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleLocationUpdate {
  vehicleId: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  timestamp: string;
}
