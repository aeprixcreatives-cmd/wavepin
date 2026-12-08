"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { NavLinks } from "./nav-links";
import { WavepinLogo } from "@/components/brand/wavepin-logo";
import { api, clearAuthSession } from "@/lib/api";

interface SidebarProps {
  role?: "operator" | "admin" | "driver";
}

export function Sidebar({ role = "operator" }: SidebarProps) {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState(
    role === "admin"
      ? "admin@wavepin.ph"
      : role === "driver"
      ? "driver@wavepin.ph"
      : "operator@wavepin.ph"
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem("pasahero_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.email) setUserEmail(parsed.email);
      }
    } catch {
      // Ignore parse errors
    }
  }, []);

  const handleSignOut = async () => {
    try {
      if (localStorage.getItem("wavepin_demo_mode") !== "1") {
        await api.post("/auth/logout");
      }
    } catch {
      // Ignore logout request failures
    } finally {
      clearAuthSession();
      localStorage.removeItem("wavepin_demo_mode");
      router.push("/login");
    }
  };

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-30 border-r bg-card">
      <div className="flex flex-col flex-1 min-h-0">
        {/* Header Logo */}
        <div className="flex items-center h-16 px-5 border-b">
          <WavepinLogo
            size="md"
            subtitle={
              role === "admin"
                ? "Admin Console"
                : role === "driver"
                ? "Crew Mobile"
                : "Fleet Operator"
            }
          />
        </div>

        {/* Navigation list */}
        <div className="flex-1 px-3 py-3 overflow-y-auto">
          <NavLinks role={role} />
        </div>

        {/* Footer info */}
        <div className="p-4 border-t space-y-2">
          <div className="text-xs text-muted-foreground px-2">
            <div>Logged in as:</div>
            <div className="font-semibold text-foreground truncate">{userEmail}</div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-500/10 rounded-md transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
