import { create } from "zustand";
import type { Vehicle, VehicleLocationUpdate } from "@/types/vehicle";

interface VehicleState {
  vehicles: Vehicle[];
  selectedVehicle: Vehicle | null;
  locations: Record<string, VehicleLocationUpdate>;
  isLoading: boolean;
  setVehicles: (vehicles: Vehicle[]) => void;
  selectVehicle: (vehicle: Vehicle | null) => void;
  updateLocation: (update: VehicleLocationUpdate) => void;
  setLoading: (loading: boolean) => void;
}

export const useVehicleStore = create<VehicleState>((set) => ({
  vehicles: [],
  selectedVehicle: null,
  locations: {},
  isLoading: false,
  setVehicles: (vehicles) => set({ vehicles }),
  selectVehicle: (vehicle) => set({ selectedVehicle: vehicle }),
  updateLocation: (update) =>
    set((state) => ({
      locations: {
        ...state.locations,
        [update.vehicleId]: update,
      },
    })),
  setLoading: (isLoading) => set({ isLoading }),
}));
