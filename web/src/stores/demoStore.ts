"use client";

import { create } from "zustand";

export type DemoRole = "ADMIN" | "OPERATOR" | "DRIVER" | "CONDUCTOR";

export interface DemoStop {
  name: string;
  lat: number;
  lng: number;
  seq: number;
}

export interface DemoRoute {
  id: string;
  code: string;
  name: string;
  origin: string;
  destination: string;
  distanceKm: number;
  isActive: boolean;
  stops: DemoStop[];
}

export interface DemoVehicle {
  id: string;
  plateNumber: string;
  model: string;
  type: "MODERN_JEEPNEY" | "BUS" | "UV_EXPRESS" | "JEEPNEY";
  capacity: number;
  routeId: string;
  assignedDriverId: string | null;
  status: "ONLINE" | "IDLE" | "OFFLINE";
  cvStatus: "ONLINE" | "DEGRADED" | "OFFLINE";
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  stopProgress: number; // fractional index along route stops
  odometerKm: number;
  nextPmsKm: number;
  isActive: boolean;
  lastLocationUpdate: string;
}

export interface DemoTripEvent {
  id: string;
  time: string;
  type: "BOARD" | "ALIGHT" | "FARE" | "CV_BOARD" | "CV_ALIGHT";
  source: "MANUAL" | "COMPUTER_VISION";
  count: number;
  fareType?: "REGULAR" | "STUDENT" | "SENIOR" | "PWD";
  fareAmount?: number;
  location: string;
}

export interface DemoTrip {
  id: string;
  vehicleId: string;
  routeId: string;
  driverId: string;
  conductorId: string | null;
  status: "IN_PROGRESS" | "COMPLETED";
  startTime: string;
  endTime: string | null;
  totalBoarded: number;
  totalAlighted: number;
  cvBoarded: number;
  cvAlighted: number;
  maxOccupancy: number;
  revenueCollected: number;
  expectedRevenue: number;
  events: DemoTripEvent[];
}

export interface DemoAlert {
  id: string;
  tripId: string;
  vehicleId: string;
  plateNumber: string;
  routeName: string;
  manualCount: number;
  cvCount: number;
  diffCount: number;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED" | "DISMISSED";
  notes: string;
  timestamp: string;
  locationName: string;
}

export interface DemoUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: DemoRole;
  isActive: boolean;
  createdAt: string;
}

export interface DemoFareConfig {
  id: string;
  routeId: string;
  vehicleType: "MODERN_JEEPNEY" | "BUS" | "UV_EXPRESS" | "JEEPNEY";
  fareType: "REGULAR" | "STUDENT" | "SENIOR" | "PWD";
  baseFare: number;
  baseDistanceKm: number;
  perKmRate: number;
}

export interface DemoMaintenanceItem {
  id: string;
  vehicleId: string;
  plateNumber: string;
  model: string;
  odometerKm: number;
  nextOilKm: number;
  brakeHealthPct: number;
  tireHealthPct: number;
  ltoExpiry: string;
  ltfrbStatus: "COMPLIANT" | "DUE_SOON" | "OVERDUE";
  preTripChecked: boolean;
  notes: string;
}

export interface DemoHotspot {
  id: string;
  zoneName: string;
  corridor: string;
  lat: number;
  lng: number;
  avgHourlyWaiting: number;
  peakHours: string;
  vendorOpportunityScore: number;
  topDemographics: string;
  surgeTrend: string;
}

export interface DemoAuditEntry {
  id: string;
  actor: string;
  role: DemoRole;
  action: string;
  target: string;
  timestamp: string;
}

interface WavepinDemoState {
  isDemoMode: boolean;
  gpsSimRunning: boolean;
  routes: DemoRoute[];
  vehicles: DemoVehicle[];
  trips: DemoTrip[];
  alerts: DemoAlert[];
  users: DemoUser[];
  fareConfigs: DemoFareConfig[];
  maintenance: DemoMaintenanceItem[];
  hotspots: DemoHotspot[];
  auditLogs: DemoAuditEntry[];

  setDemoMode: (val: boolean) => void;
  setGpsSimRunning: (running: boolean) => void;
  tickGpsSimulation: () => void;

  // Operator & Admin CRUD actions
  updateAlertStatus: (id: string, status: DemoAlert["status"], notes?: string, actor?: string) => void;
  markAllAlertsReviewed: (actor?: string) => void;
  addVehicle: (v: Omit<DemoVehicle, "id" | "stopProgress" | "lastLocationUpdate">) => void;
  toggleVehicleActive: (id: string) => void;
  addUser: (u: Omit<DemoUser, "id" | "createdAt">) => void;
  updateUser: (id: string, patch: Partial<DemoUser>) => void;
  updateFareConfig: (id: string, patch: Partial<DemoFareConfig>) => void;
  addRoute: (r: Omit<DemoRoute, "id">) => void;
  togglePreTripCheck: (vehicleId: string) => void;

  // Driver / Conductor Simulator Actions
  recordDriverBoarding: (tripId: string, count?: number) => void;
  recordDriverAlighting: (tripId: string, count?: number) => void;
  recordDriverFare: (tripId: string, fareType: DemoFareConfig["fareType"], count?: number) => void;
  triggerCvMismatch: (tripId: string) => void;
  appendAudit: (actor: string, role: DemoRole, action: string, target: string) => void;
}

const initialRoutes: DemoRoute[] = [
  {
    id: "r1",
    code: "R01-QCTAF",
    name: "Quezon Ave – Taft Ave via España",
    origin: "Philcoa / QC Circle",
    destination: "Taft Ave / Buendia",
    distanceKm: 16.5,
    isActive: true,
    stops: [
      { name: "Philcoa Terminal", lat: 14.6538, lng: 121.0532, seq: 1 },
      { name: "Quezon Ave MRT", lat: 14.6429, lng: 121.0384, seq: 2 },
      { name: "Welcome Rotonda", lat: 14.6191, lng: 121.0016, seq: 3 },
      { name: "UST España", lat: 14.6083, lng: 120.9897, seq: 4 },
      { name: "Quiapo Church", lat: 14.5988, lng: 120.9837, seq: 5 },
      { name: "Manila City Hall", lat: 14.5898, lng: 120.9818, seq: 6 },
      { name: "Buendia Taft", lat: 14.5544, lng: 120.9972, seq: 7 },
    ],
  },
  {
    id: "r2",
    code: "R02-EDSA",
    name: "EDSA Busway Carousel",
    origin: "Monumento, Caloocan",
    destination: "PITX, Parañaque",
    distanceKm: 28.0,
    isActive: true,
    stops: [
      { name: "Monumento", lat: 14.6575, lng: 120.9836, seq: 1 },
      { name: "North Ave", lat: 14.6534, lng: 121.0322, seq: 2 },
      { name: "Cubao", lat: 14.6192, lng: 121.0514, seq: 3 },
      { name: "Ortigas", lat: 14.5869, lng: 121.0578, seq: 4 },
      { name: "Guadalupe", lat: 14.5671, lng: 121.0452, seq: 5 },
      { name: "One Ayala", lat: 14.5492, lng: 121.0278, seq: 6 },
      { name: "PITX", lat: 14.5097, lng: 120.9917, seq: 7 },
    ],
  },
  {
    id: "r3",
    code: "R03-FMRKT",
    name: "Fairview – Cubao Express",
    origin: "SM Fairview",
    destination: "Araneta City Cubao",
    distanceKm: 18.2,
    isActive: true,
    stops: [
      { name: "SM Fairview", lat: 14.7341, lng: 121.0579, seq: 1 },
      { name: "Commonwealth Market", lat: 14.6967, lng: 121.0846, seq: 2 },
      { name: "Tandang Sora", lat: 14.6718, lng: 121.0695, seq: 3 },
      { name: "Philcoa", lat: 14.6538, lng: 121.0532, seq: 4 },
      { name: "Araneta Cubao", lat: 14.6192, lng: 121.0514, seq: 5 },
    ],
  },
];

const initialUsers: DemoUser[] = [
  {
    id: "u-admin",
    email: "admin@pasahero.ph",
    firstName: "Maria",
    lastName: "Santos",
    phone: "+63 917 123 4567",
    role: "ADMIN",
    isActive: true,
    createdAt: "2026-10-12T08:00:00Z",
  },
  {
    id: "u-op",
    email: "operator@pasahero.ph",
    firstName: "Juan",
    lastName: "Dela Cruz",
    phone: "+63 918 123 4567",
    role: "OPERATOR",
    isActive: true,
    createdAt: "2026-10-14T09:15:00Z",
  },
  {
    id: "u-drv1",
    email: "driver@pasahero.ph",
    firstName: "Roberto",
    lastName: "Reyes",
    phone: "+63 919 123 4567",
    role: "DRIVER",
    isActive: true,
    createdAt: "2026-10-18T10:30:00Z",
  },
  {
    id: "u-con1",
    email: "conductor@pasahero.ph",
    firstName: "Eduardo",
    lastName: "Mendoza",
    phone: "+63 920 123 4567",
    role: "CONDUCTOR",
    isActive: true,
    createdAt: "2026-10-18T10:35:00Z",
  },
  {
    id: "u-drv2",
    email: "carlo.bautista@wavepin.ph",
    firstName: "Carlo",
    lastName: "Bautista",
    phone: "+63 917 884 2210",
    role: "DRIVER",
    isActive: true,
    createdAt: "2026-11-02T07:45:00Z",
  },
  {
    id: "u-con2",
    email: "liza.ramos@wavepin.ph",
    firstName: "Liza",
    lastName: "Ramos",
    phone: "+63 918 552 9901",
    role: "CONDUCTOR",
    isActive: true,
    createdAt: "2026-11-03T07:45:00Z",
  },
];

const initialVehicles: DemoVehicle[] = [
  {
    id: "v1",
    plateNumber: "ABC-1234",
    model: "Hino Modern PUV Class 2",
    type: "MODERN_JEEPNEY",
    capacity: 23,
    routeId: "r1",
    assignedDriverId: "u-drv1",
    status: "ONLINE",
    cvStatus: "ONLINE",
    lat: 14.6191,
    lng: 121.0016,
    speed: 29,
    heading: 215,
    stopProgress: 2.0,
    odometerKm: 48420,
    nextPmsKm: 50000,
    isActive: true,
    lastLocationUpdate: new Date().toISOString(),
  },
  {
    id: "v2",
    plateNumber: "XYZ-9876",
    model: "Yutong City Bus Low Floor",
    type: "BUS",
    capacity: 55,
    routeId: "r2",
    assignedDriverId: "u-drv2",
    status: "ONLINE",
    cvStatus: "ONLINE",
    lat: 14.5869,
    lng: 121.0578,
    speed: 36,
    heading: 195,
    stopProgress: 3.0,
    odometerKm: 71900,
    nextPmsKm: 72500,
    isActive: true,
    lastLocationUpdate: new Date().toISOString(),
  },
  {
    id: "v3",
    plateNumber: "NDB-1024",
    model: "Isuzu Modern PUV Class 3",
    type: "MODERN_JEEPNEY",
    capacity: 26,
    routeId: "r1",
    assignedDriverId: "u-drv2",
    status: "ONLINE",
    cvStatus: "ONLINE",
    lat: 14.6083,
    lng: 120.9897,
    speed: 24,
    heading: 205,
    stopProgress: 3.2,
    odometerKm: 63110,
    nextPmsKm: 65000,
    isActive: true,
    lastLocationUpdate: new Date().toISOString(),
  },
  {
    id: "v4",
    plateNumber: "NCR-3421",
    model: "Toyota Hiace Commuter UV",
    type: "UV_EXPRESS",
    capacity: 18,
    routeId: "r3",
    assignedDriverId: "u-drv1",
    status: "ONLINE",
    cvStatus: "DEGRADED",
    lat: 14.6718,
    lng: 121.0695,
    speed: 41,
    heading: 188,
    stopProgress: 2.1,
    odometerKm: 39200,
    nextPmsKm: 40000,
    isActive: true,
    lastLocationUpdate: new Date().toISOString(),
  },
  {
    id: "v5",
    plateNumber: "PQR-1122",
    model: "Hino Modern PUV Class 2",
    type: "MODERN_JEEPNEY",
    capacity: 23,
    routeId: "r1",
    assignedDriverId: null,
    status: "IDLE",
    cvStatus: "OFFLINE",
    lat: 14.6538,
    lng: 121.0532,
    speed: 0,
    heading: 0,
    stopProgress: 0,
    odometerKm: 82640,
    nextPmsKm: 80000,
    isActive: true,
    lastLocationUpdate: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
];

const initialTrips: DemoTrip[] = [
  {
    id: "trp-1001",
    vehicleId: "v1",
    routeId: "r1",
    driverId: "u-drv1",
    conductorId: "u-con1",
    status: "IN_PROGRESS",
    startTime: new Date(Date.now() - 52 * 60 * 1000).toISOString(),
    endTime: null,
    totalBoarded: 34,
    totalAlighted: 16,
    cvBoarded: 36,
    cvAlighted: 16,
    maxOccupancy: 21,
    revenueCollected: 745,
    expectedRevenue: 790,
    events: [
      { id: "ev-1", time: "07:12 AM", type: "BOARD", source: "MANUAL", count: 8, location: "Philcoa Terminal" },
      { id: "ev-2", time: "07:12 AM", type: "FARE", source: "MANUAL", count: 8, fareType: "REGULAR", fareAmount: 144, location: "Philcoa Terminal" },
      { id: "ev-3", time: "07:24 AM", type: "CV_BOARD", source: "COMPUTER_VISION", count: 14, location: "Quezon Ave MRT" },
      { id: "ev-4", time: "07:25 AM", type: "BOARD", source: "MANUAL", count: 12, location: "Quezon Ave MRT" },
      { id: "ev-5", time: "07:38 AM", type: "ALIGHT", source: "MANUAL", count: 6, location: "Welcome Rotonda" },
    ],
  },
  {
    id: "trp-1002",
    vehicleId: "v2",
    routeId: "r2",
    driverId: "u-drv2",
    conductorId: "u-con2",
    status: "IN_PROGRESS",
    startTime: new Date(Date.now() - 68 * 60 * 1000).toISOString(),
    endTime: null,
    totalBoarded: 78,
    totalAlighted: 29,
    cvBoarded: 79,
    cvAlighted: 29,
    maxOccupancy: 52,
    revenueCollected: 2140,
    expectedRevenue: 2168,
    events: [
      { id: "ev-6", time: "06:55 AM", type: "BOARD", source: "MANUAL", count: 24, location: "Monumento" },
      { id: "ev-7", time: "07:18 AM", type: "BOARD", source: "MANUAL", count: 30, location: "North Ave" },
      { id: "ev-8", time: "07:40 AM", type: "ALIGHT", source: "MANUAL", count: 18, location: "Cubao" },
    ],
  },
  {
    id: "trp-1003",
    vehicleId: "v3",
    routeId: "r1",
    driverId: "u-drv2",
    conductorId: "u-con2",
    status: "IN_PROGRESS",
    startTime: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    endTime: null,
    totalBoarded: 38,
    totalAlighted: 12,
    cvBoarded: 43,
    cvAlighted: 14,
    maxOccupancy: 29,
    revenueCollected: 690,
    expectedRevenue: 810,
    events: [
      { id: "ev-9", time: "07:22 AM", type: "BOARD", source: "MANUAL", count: 15, location: "Philcoa Terminal" },
      { id: "ev-10", time: "07:39 AM", type: "CV_BOARD", source: "COMPUTER_VISION", count: 18, location: "UST España" },
      { id: "ev-11", time: "07:40 AM", type: "BOARD", source: "MANUAL", count: 13, location: "UST España" },
    ],
  },
  {
    id: "trp-1004",
    vehicleId: "v4",
    routeId: "r3",
    driverId: "u-drv1",
    conductorId: null,
    status: "IN_PROGRESS",
    startTime: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    endTime: null,
    totalBoarded: 19,
    totalAlighted: 5,
    cvBoarded: 19,
    cvAlighted: 5,
    maxOccupancy: 16,
    revenueCollected: 475,
    expectedRevenue: 475,
    events: [],
  },
  {
    id: "trp-0998",
    vehicleId: "v1",
    routeId: "r1",
    driverId: "u-drv1",
    conductorId: "u-con1",
    status: "COMPLETED",
    startTime: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    endTime: new Date(Date.now() - 3.5 * 60 * 60 * 1000).toISOString(),
    totalBoarded: 64,
    totalAlighted: 64,
    cvBoarded: 66,
    cvAlighted: 65,
    maxOccupancy: 23,
    revenueCollected: 1420,
    expectedRevenue: 1465,
    events: [],
  },
  {
    id: "trp-0997",
    vehicleId: "v2",
    routeId: "r2",
    driverId: "u-drv2",
    conductorId: "u-con2",
    status: "COMPLETED",
    startTime: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    endTime: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    totalBoarded: 112,
    totalAlighted: 112,
    cvBoarded: 114,
    cvAlighted: 113,
    maxOccupancy: 54,
    revenueCollected: 3180,
    expectedRevenue: 3240,
    events: [],
  },
];

const initialAlerts: DemoAlert[] = [
  {
    id: "alt-301",
    tripId: "trp-1003",
    vehicleId: "v3",
    plateNumber: "NDB-1024",
    routeName: "Quezon Ave – Taft Ave via España",
    manualCount: 50,
    cvCount: 57,
    diffCount: 7,
    severity: "HIGH",
    status: "OPEN",
    notes: "YOLOv8 ByteTrack logged 5 extra boardings at UST España stop not tapped by conductor.",
    timestamp: new Date(Date.now() - 7 * 60 * 1000).toISOString(),
    locationName: "UST España Gate 2",
  },
  {
    id: "alt-302",
    tripId: "trp-1001",
    vehicleId: "v1",
    plateNumber: "ABC-1234",
    routeName: "Quezon Ave – Taft Ave via España",
    manualCount: 50,
    cvCount: 52,
    diffCount: 2,
    severity: "MEDIUM",
    status: "OPEN",
    notes: "2 unlogged entries detected during Quezon Ave MRT rush boarding.",
    timestamp: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    locationName: "Quezon Ave MRT",
  },
  {
    id: "alt-303",
    tripId: "trp-1002",
    vehicleId: "v2",
    plateNumber: "XYZ-9876",
    routeName: "EDSA Busway Carousel",
    manualCount: 107,
    cvCount: 108,
    diffCount: 1,
    severity: "LOW",
    status: "ACKNOWLEDGED",
    notes: "Within tolerance; monitored at Ortigas station.",
    timestamp: new Date(Date.now() - 32 * 60 * 1000).toISOString(),
    locationName: "Ortigas Carousel",
  },
  {
    id: "alt-299",
    tripId: "trp-0998",
    vehicleId: "v1",
    plateNumber: "ABC-1234",
    routeName: "Quezon Ave – Taft Ave via España",
    manualCount: 128,
    cvCount: 131,
    diffCount: 3,
    severity: "MEDIUM",
    status: "RESOLVED",
    notes: "Verified against senior citizen pass exemption; settled at remittance.",
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    locationName: "Quiapo Church",
  },
];

const initialFareConfigs: DemoFareConfig[] = [
  { id: "fc-1", routeId: "r1", vehicleType: "MODERN_JEEPNEY", fareType: "REGULAR", baseFare: 15, baseDistanceKm: 4, perKmRate: 2.2 },
  { id: "fc-2", routeId: "r1", vehicleType: "MODERN_JEEPNEY", fareType: "STUDENT", baseFare: 12, baseDistanceKm: 4, perKmRate: 1.8 },
  { id: "fc-3", routeId: "r1", vehicleType: "MODERN_JEEPNEY", fareType: "SENIOR", baseFare: 12, baseDistanceKm: 4, perKmRate: 1.8 },
  { id: "fc-4", routeId: "r1", vehicleType: "MODERN_JEEPNEY", fareType: "PWD", baseFare: 12, baseDistanceKm: 4, perKmRate: 1.8 },
  { id: "fc-5", routeId: "r2", vehicleType: "BUS", fareType: "REGULAR", baseFare: 15, baseDistanceKm: 5, perKmRate: 2.65 },
  { id: "fc-6", routeId: "r2", vehicleType: "BUS", fareType: "STUDENT", baseFare: 12, baseDistanceKm: 5, perKmRate: 2.15 },
  { id: "fc-7", routeId: "r3", vehicleType: "UV_EXPRESS", fareType: "REGULAR", baseFare: 25, baseDistanceKm: 4, perKmRate: 3.0 },
];

const initialMaintenance: DemoMaintenanceItem[] = [
  {
    id: "m-1",
    vehicleId: "v1",
    plateNumber: "ABC-1234",
    model: "Hino Modern PUV Class 2",
    odometerKm: 48420,
    nextOilKm: 50000,
    brakeHealthPct: 84,
    tireHealthPct: 79,
    ltoExpiry: "2027-04-18",
    ltfrbStatus: "COMPLIANT",
    preTripChecked: true,
    notes: "PMS scheduled in 1,580 km; camera lens cleaned.",
  },
  {
    id: "m-2",
    vehicleId: "v2",
    plateNumber: "XYZ-9876",
    model: "Yutong City Bus Low Floor",
    odometerKm: 71900,
    nextOilKm: 72500,
    brakeHealthPct: 68,
    tireHealthPct: 71,
    ltoExpiry: "2027-01-12",
    ltfrbStatus: "DUE_SOON",
    preTripChecked: true,
    notes: "Oil & air filter PMS due within 600 km; LTO renewal next month.",
  },
  {
    id: "m-3",
    vehicleId: "v3",
    plateNumber: "NDB-1024",
    model: "Isuzu Modern PUV Class 3",
    odometerKm: 63110,
    nextOilKm: 65000,
    brakeHealthPct: 74,
    tireHealthPct: 82,
    ltoExpiry: "2027-06-30",
    ltfrbStatus: "COMPLIANT",
    preTripChecked: true,
    notes: "Rear suspension inspected; overloading flagged on morning rush.",
  },
  {
    id: "m-4",
    vehicleId: "v5",
    plateNumber: "PQR-1122",
    model: "Hino Modern PUV Class 2",
    odometerKm: 82640,
    nextOilKm: 80000,
    brakeHealthPct: 38,
    tireHealthPct: 45,
    ltoExpiry: "2026-12-22",
    ltfrbStatus: "OVERDUE",
    preTripChecked: false,
    notes: "Held at Philcoa depot: brake pad replacement & 80k PMS overdue.",
  },
];

const initialHotspots: DemoHotspot[] = [
  {
    id: "hs-1",
    zoneName: "UST España Overpass & Gate 2",
    corridor: "Quezon Ave – Taft (R01)",
    lat: 14.6083,
    lng: 120.9897,
    avgHourlyWaiting: 185,
    peakHours: "6:30–9:00 AM, 4:30–7:30 PM",
    vendorOpportunityScore: 96,
    topDemographics: "Students & Commuters",
    surgeTrend: "+22% vs last week",
  },
  {
    id: "hs-2",
    zoneName: "Philcoa Waiting Shed",
    corridor: "Commonwealth / QC Circle (R01/R03)",
    lat: 14.6538,
    lng: 121.0532,
    avgHourlyWaiting: 240,
    peakHours: "5:45–8:45 AM, 5:00–8:00 PM",
    vendorOpportunityScore: 94,
    topDemographics: "Office Workers & Transfer Riders",
    surgeTrend: "+18% vs last week",
  },
  {
    id: "hs-3",
    zoneName: "Ortigas EDSA Carousel Bay",
    corridor: "EDSA Busway (R02)",
    lat: 14.5869,
    lng: 121.0578,
    avgHourlyWaiting: 310,
    peakHours: "7:00–9:30 AM, 5:30–8:30 PM",
    vendorOpportunityScore: 98,
    topDemographics: "BPO & Corporate Commuters",
    surgeTrend: "+27% vs last week",
  },
  {
    id: "hs-4",
    zoneName: "Quiapo Church Loading Zone",
    corridor: "España – Taft (R01)",
    lat: 14.5988,
    lng: 120.9837,
    avgHourlyWaiting: 162,
    peakHours: "10:00 AM–1:00 PM, 4:00–7:00 PM",
    vendorOpportunityScore: 89,
    topDemographics: "Shoppers & General Public",
    surgeTrend: "+11% vs last week",
  },
  {
    id: "hs-5",
    zoneName: "Monumento Terminal Bay",
    corridor: "EDSA Northbound (R02)",
    lat: 14.6575,
    lng: 120.9836,
    avgHourlyWaiting: 215,
    peakHours: "5:30–8:30 AM, 5:00–7:30 PM",
    vendorOpportunityScore: 91,
    topDemographics: "North Metro Transfers",
    surgeTrend: "+15% vs last week",
  },
];

const initialAuditLogs: DemoAuditEntry[] = [
  {
    id: "aud-1",
    actor: "Juan Dela Cruz",
    role: "OPERATOR",
    action: "Resolved Discrepancy Alert",
    target: "Alert #alt-299 (ABC-1234)",
    timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: "aud-2",
    actor: "Maria Santos",
    role: "ADMIN",
    action: "Updated LTFRB Student Discount Matrix",
    target: "Route R01-QCTAF (₱12.00 base)",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "aud-3",
    actor: "Eduardo Mendoza",
    role: "CONDUCTOR",
    action: "Started Trip Shift",
    target: "ABC-1234 • trp-1001",
    timestamp: new Date(Date.now() - 52 * 60 * 1000).toISOString(),
  },
];

export const useWavepinStore = create<WavepinDemoState>((set, get) => ({
  isDemoMode: true,
  gpsSimRunning: true,
  routes: initialRoutes,
  vehicles: initialVehicles,
  trips: initialTrips,
  alerts: initialAlerts,
  users: initialUsers,
  fareConfigs: initialFareConfigs,
  maintenance: initialMaintenance,
  hotspots: initialHotspots,
  auditLogs: initialAuditLogs,

  setDemoMode: (val) => set({ isDemoMode: val }),
  setGpsSimRunning: (running) => set({ gpsSimRunning: running }),

  tickGpsSimulation: () => {
    const { routes, vehicles } = get();
    const updated = vehicles.map((v) => {
      if (v.status !== "ONLINE") return v;
      const route = routes.find((r) => r.id === v.routeId);
      if (!route || route.stops.length < 2) return v;

      const maxIdx = route.stops.length - 1;
      let nextProg = v.stopProgress + 0.08;
      if (nextProg >= maxIdx) nextProg = 0;

      const idx0 = Math.floor(nextProg);
      const idx1 = Math.min(maxIdx, idx0 + 1);
      const frac = nextProg - idx0;
      const s0 = route.stops[idx0];
      const s1 = route.stops[idx1];

      const lat = s0.lat + (s1.lat - s0.lat) * frac;
      const lng = s0.lng + (s1.lng - s0.lng) * frac;
      const speed = Math.max(18, Math.min(48, Math.round(v.speed + (Math.random() * 6 - 3))));

      return {
        ...v,
        lat,
        lng,
        speed,
        stopProgress: nextProg,
        lastLocationUpdate: new Date().toISOString(),
      };
    });
    set({ vehicles: updated });
  },

  appendAudit: (actor, role, action, target) => {
    const entry: DemoAuditEntry = {
      id: `aud-${Date.now()}`,
      actor,
      role,
      action,
      target,
      timestamp: new Date().toISOString(),
    };
    set((s) => ({ auditLogs: [entry, ...s.auditLogs].slice(0, 30) }));
  },

  updateAlertStatus: (id, status, notes, actor = "Juan Dela Cruz") => {
    set((s) => ({
      alerts: s.alerts.map((a) =>
        a.id === id ? { ...a, status, ...(notes ? { notes } : {}) } : a
      ),
    }));
    get().appendAudit(actor, "OPERATOR", `Marked Alert ${status}`, `Alert #${id}`);
  },

  markAllAlertsReviewed: (actor = "Juan Dela Cruz") => {
    set((s) => ({
      alerts: s.alerts.map((a) =>
        a.status === "OPEN" ? { ...a, status: "ACKNOWLEDGED" } : a
      ),
    }));
    get().appendAudit(actor, "OPERATOR", "Acknowledged All Open Alerts", "Fleet Alert Feed");
  },

  addVehicle: (v) => {
    const id = `v-${Date.now()}`;
    set((s) => ({
      vehicles: [
        {
          ...v,
          id,
          stopProgress: 0,
          lastLocationUpdate: new Date().toISOString(),
        },
        ...s.vehicles,
      ],
    }));
    get().appendAudit("Maria Santos", "ADMIN", "Registered Vehicle", v.plateNumber);
  },

  toggleVehicleActive: (id) => {
    set((s) => ({
      vehicles: s.vehicles.map((v) =>
        v.id === id
          ? { ...v, isActive: !v.isActive, status: !v.isActive ? "ONLINE" : "OFFLINE" }
          : v
      ),
    }));
  },

  addUser: (u) => {
    const id = `u-${Date.now()}`;
    set((s) => ({
      users: [{ ...u, id, createdAt: new Date().toISOString() }, ...s.users],
    }));
    get().appendAudit("Maria Santos", "ADMIN", "Created User Account", `${u.email} (${u.role})`);
  },

  updateUser: (id, patch) => {
    set((s) => ({
      users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    }));
    get().appendAudit("Maria Santos", "ADMIN", "Updated User Profile/Role", `User ${id}`);
  },

  updateFareConfig: (id, patch) => {
    set((s) => ({
      fareConfigs: s.fareConfigs.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
    get().appendAudit("Maria Santos", "ADMIN", "Updated LTFRB Fare Config", `Config ${id}`);
  },

  addRoute: (r) => {
    const id = `r-${Date.now()}`;
    set((s) => ({ routes: [...s.routes, { ...r, id }] }));
    get().appendAudit("Maria Santos", "ADMIN", "Added Transit Route", `${r.code} - ${r.name}`);
  },

  togglePreTripCheck: (vehicleId) => {
    set((s) => ({
      maintenance: s.maintenance.map((m) =>
        m.vehicleId === vehicleId ? { ...m, preTripChecked: !m.preTripChecked } : m
      ),
    }));
  },

  recordDriverBoarding: (tripId, count = 1) => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    set((s) => ({
      trips: s.trips.map((t) => {
        if (t.id !== tripId) return t;
        const totalBoarded = t.totalBoarded + count;
        const cvBoarded = t.cvBoarded + count;
        const occupancy = Math.max(0, totalBoarded - t.totalAlighted);
        return {
          ...t,
          totalBoarded,
          cvBoarded,
          maxOccupancy: Math.max(t.maxOccupancy, occupancy),
          expectedRevenue: t.expectedRevenue + count * 18,
          events: [
            {
              id: `ev-${Date.now()}`,
              time: nowLabel,
              type: "BOARD",
              source: "MANUAL",
              count,
              location: "Live Route Stop",
            },
            ...t.events,
          ],
        };
      }),
    }));
  },

  recordDriverAlighting: (tripId, count = 1) => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    set((s) => ({
      trips: s.trips.map((t) => {
        if (t.id !== tripId) return t;
        const current = Math.max(0, t.totalBoarded - t.totalAlighted);
        if (current <= 0) return t;
        const actualAlight = Math.min(current, count);
        return {
          ...t,
          totalAlighted: t.totalAlighted + actualAlight,
          cvAlighted: t.cvAlighted + actualAlight,
          events: [
            {
              id: `ev-${Date.now()}`,
              time: nowLabel,
              type: "ALIGHT",
              source: "MANUAL",
              count: actualAlight,
              location: "Live Route Stop",
            },
            ...t.events,
          ],
        };
      }),
    }));
  },

  recordDriverFare: (tripId, fareType, count = 1) => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const unitFare = fareType === "REGULAR" ? 18 : 14.4;
    const totalFare = Math.round(unitFare * count * 100) / 100;
    set((s) => ({
      trips: s.trips.map((t) => {
        if (t.id !== tripId) return t;
        return {
          ...t,
          revenueCollected: Math.round((t.revenueCollected + totalFare) * 100) / 100,
          events: [
            {
              id: `ev-${Date.now()}`,
              time: nowLabel,
              type: "FARE",
              source: "MANUAL",
              count,
              fareType,
              fareAmount: totalFare,
              location: "In-Transit Ticket",
            },
            ...t.events,
          ],
        };
      }),
    }));
  },

  triggerCvMismatch: (tripId) => {
    const nowLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const trip = get().trips.find((t) => t.id === tripId);
    if (!trip) return;
    const vehicle = get().vehicles.find((v) => v.id === trip.vehicleId);
    const route = get().routes.find((r) => r.id === trip.routeId);

    const addedCv = 3;
    const newCvBoarded = trip.cvBoarded + addedCv;
    const newExpected = trip.expectedRevenue + addedCv * 18;
    const manualTotal = trip.totalBoarded + trip.totalAlighted;
    const cvTotal = newCvBoarded + trip.cvAlighted;
    const diff = Math.abs(cvTotal - manualTotal);

    set((s) => ({
      trips: s.trips.map((t) =>
        t.id === tripId
          ? {
              ...t,
              cvBoarded: newCvBoarded,
              expectedRevenue: newExpected,
              events: [
                {
                  id: `ev-${Date.now()}`,
                  time: nowLabel,
                  type: "CV_BOARD",
                  source: "COMPUTER_VISION",
                  count: addedCv,
                  location: "YOLOv8 Door ROI",
                },
                ...t.events,
              ],
            }
          : t
      ),
      alerts: [
        {
          id: `alt-${Date.now().toString().slice(-4)}`,
          tripId,
          vehicleId: trip.vehicleId,
          plateNumber: vehicle?.plateNumber || "ABC-1234",
          routeName: route?.name || "Active Route",
          manualCount: manualTotal,
          cvCount: cvTotal,
          diffCount: diff,
          severity: diff >= 5 ? "HIGH" : "MEDIUM",
          status: "OPEN",
          notes: `Simulated YOLOv8 detection: +${addedCv} unrecorded boarding(s) crossed door ROI.`,
          timestamp: new Date().toISOString(),
          locationName: "Simulated Stop Check",
        },
        ...s.alerts,
      ],
    }));
  },
}));
