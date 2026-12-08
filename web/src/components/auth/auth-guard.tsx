"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearAuthSession, refreshAccessToken } from "@/lib/api";

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

const isJwtExpired = (token: string): boolean => {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64));
    if (!payload?.exp) return false;
    return Date.now() >= payload.exp * 1000 - 5000;
  } catch {
    return true;
  }
};

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;

    const verify = async () => {
      const isDemo = localStorage.getItem("wavepin_demo_mode") === "1";
      let token = localStorage.getItem("pasahero_token");
      const rawUser = localStorage.getItem("pasahero_user");

      if (!rawUser || (!token && !isDemo)) {
        router.replace("/login");
        return;
      }

      if (!isDemo && token && isJwtExpired(token)) {
        token = await refreshAccessToken();
        if (!token) {
          clearAuthSession();
          if (active) router.replace("/login");
          return;
        }
      }

      try {
        const user = JSON.parse(rawUser);
        const role = String(user?.role || "").toUpperCase();
        if (!allowedRoles.includes(role)) {
          if (role === "ADMIN") {
            router.replace("/users");
          } else if (role === "OPERATOR") {
            router.replace("/dashboard");
          } else if (role === "DRIVER" || role === "CONDUCTOR") {
            router.replace("/driver");
          } else {
            router.replace("/login");
          }
          return;
        }
        if (active) setAuthorized(true);
      } catch {
        clearAuthSession();
        localStorage.removeItem("wavepin_demo_mode");
        if (active) router.replace("/login");
      }
    };

    verify();

    return () => {
      active = false;
    };
  }, [allowedRoles, router]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Verifying Wavepin session...
      </div>
    );
  }

  return <>{children}</>;
}
