import { create } from "zustand";
import type { DiscrepancyAlert } from "@/types/trip";

interface AlertState {
  alerts: DiscrepancyAlert[];
  unreadCount: number;
  addAlert: (alert: DiscrepancyAlert) => void;
  resolveAlert: (alertId: string) => void;
  clearAlerts: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  alerts: [],
  unreadCount: 0,
  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts],
      unreadCount: state.unreadCount + 1,
    })),
  resolveAlert: (alertId) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === alertId ? { ...a, resolved: true } : a
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),
  clearAlerts: () => set({ alerts: [], unreadCount: 0 }),
}));
