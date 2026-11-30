"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

export function AuthGuard({ children, allowedRoles }: AuthGuardProps) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("pasahero_token");
    const rawUser = localStorage.getItem("pasahero_user");

    if (!token || !rawUser) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(rawUser);
      const role = String(user?.role || "").toUpperCase();
      if (!allowedRoles.includes(role)) {
        router.replace(role === "ADMIN" ? "/users" : "/login");
        return;
      }
      setAuthorized(true);
    } catch {
      localStorage.removeItem("pasahero_token");
      localStorage.removeItem("pasahero_refresh_token");
      localStorage.removeItem("pasahero_user");
      router.replace("/login");
    }
  }, [allowedRoles, router]);

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Verifying session...
      </div>
    );
  }

  return <>{children}</>;
}
