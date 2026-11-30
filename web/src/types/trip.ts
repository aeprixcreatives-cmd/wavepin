export type TripStatus = "scheduled" | "active" | "completed" | "cancelled";

export interface Trip {
  id: string;
  vehicleId: string;
  routeId: string;
  driverId: string;
  conductorId: string;
  startTime: string;
  endTime?: string | null;
  status: TripStatus;
  currentOccupancy: number;
  totalBoardedManual: number;
  totalBoardedCV: number;
  totalAlightedManual: number;
  totalAlightedCV: number;
  estimatedRevenue: number;
  createdAt: string;
}

export interface PassengerEvent {
  id: string;
  tripId: string;
  vehicleId: string;
  stopId?: string;
  type: "board" | "alight";
  source: "manual" | "cv";
  count: number;
  timestamp: string;
}

export interface DiscrepancyAlert {
  id: string;
  tripId: string;
  vehicleId: string;
  stopName: string;
  manualCount: number;
  cvCount: number;
  discrepancyDiff: number;
  severity: "low" | "medium" | "high";
  resolved: boolean;
  timestamp: string;
}

export interface FareConfig {
  id: string;
  baseFare: number;
  baseDistanceKm: number;
  perKmRate: number;
  discountPercentage: number;
  effectiveDate: string;
}
