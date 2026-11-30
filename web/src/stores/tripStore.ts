import { create } from "zustand";
import type { Trip } from "@/types/trip";

interface TripState {
  trips: Trip[];
  activeTrips: Trip[];
  selectedTrip: Trip | null;
  isLoading: boolean;
  setTrips: (trips: Trip[]) => void;
  setActiveTrips: (activeTrips: Trip[]) => void;
  selectTrip: (trip: Trip | null) => void;
  updateTripPassengerCount: (tripId: string, currentOccupancy: number) => void;
  setLoading: (loading: boolean) => void;
}

export const useTripStore = create<TripState>((set) => ({
  trips: [],
  activeTrips: [],
  selectedTrip: null,
  isLoading: false,
  setTrips: (trips) => set({ trips }),
  setActiveTrips: (activeTrips) => set({ activeTrips }),
  selectTrip: (trip) => set({ selectedTrip: trip }),
  updateTripPassengerCount: (tripId, currentOccupancy) =>
    set((state) => ({
      activeTrips: state.activeTrips.map((t) =>
        t.id === tripId ? { ...t, currentOccupancy } : t
      ),
      selectedTrip:
        state.selectedTrip?.id === tripId
          ? { ...state.selectedTrip, currentOccupancy }
          : state.selectedTrip,
    })),
  setLoading: (isLoading) => set({ isLoading }),
}));
