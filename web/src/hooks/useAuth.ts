"use client";

import { useState, useCallback } from "react";
import type { UserRole, UserProfile } from "@/types/user";

export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>({
    id: "usr-01",
    name: "Fleet Operator",
    email: "operator@pasahero.ph",
    role: "operator",
    createdAt: new Date().toISOString(),
  });

  const [isLoading, setIsLoading] = useState<boolean>(false);

  const login = useCallback(async (email: string, role: UserRole) => {
    setIsLoading(true);
    setUser({
      id: "usr-" + Math.floor(Math.random() * 1000),
      name: email.split("@")[0],
      email,
      role,
      createdAt: new Date().toISOString(),
    });
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
    setUser(null);
  }, []);

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    isAdmin: user?.role === "admin",
    isOperator: user?.role === "operator",
    isConductor: user?.role === "conductor",
    isDriver: user?.role === "driver",
    login,
    logout,
  };
}
