import { EventDirection, EventSource, AlertSeverity, FareType } from './enums';
import { AuthUser } from './express';

export interface VehicleLocationPayload {
  vehicleId: string;
  tripId?: string;
  latitude: number;
  longitude: number;
  speed?: number | null;
  heading?: number | null;
  timestamp: string | Date;
}

export interface PassengerUpdatePayload {
  tripId: string;
  vehicleId: string;
  currentCount: number;
  delta: number;
  direction: EventDirection;
  source: EventSource;
  timestamp: string | Date;
}

export interface TripStartedPayload {
  tripId: string;
  vehicleId: string;
  routeId: string;
  driverId: string;
  conductorId?: string | null;
  startTime: string | Date;
}

export interface TripEndedPayload {
  tripId: string;
  vehicleId: string;
  endTime: string | Date;
  totalBoarded: number;
  totalAlighted: number;
  revenue: number;
}

export interface DiscrepancyAlertPayload {
  alertId: string;
  tripId: string;
  vehicleId: string;
  severity: AlertSeverity;
  manualCount: number;
  cvCount: number;
  diffCount: number;
  timestamp: string | Date;
}

export interface FareCollectedPayload {
  tripId: string;
  vehicleId: string;
  fareType: FareType;
  amount: number;
  count: number;
  timestamp: string | Date;
}

export interface CvHeartbeatPayload {
  deviceId: string;
  vehicleId: string;
  fps: number;
  model: string;
  status: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  lastSeenAt: string;
}

export interface ServerToClientEvents {
  'vehicle:location': (data: VehicleLocationPayload) => void;
  'passenger:update': (data: PassengerUpdatePayload) => void;
  'trip:started': (data: TripStartedPayload) => void;
  'trip:ended': (data: TripEndedPayload) => void;
  'discrepancy:alert': (data: DiscrepancyAlertPayload) => void;
  'fare:collected': (data: FareCollectedPayload) => void;
  'cv:heartbeat': (data: CvHeartbeatPayload) => void;
}

export interface ClientToServerEvents {
  'subscribe:vehicle': (vehicleId: string) => void;
  'unsubscribe:vehicle': (vehicleId: string) => void;
  'subscribe:trip': (tripId: string) => void;
  'unsubscribe:trip': (tripId: string) => void;
  'join:room': (room: string) => void;
  'leave:room': (room: string) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  user?: AuthUser;
}
