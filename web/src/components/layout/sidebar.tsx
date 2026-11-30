"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bus, LogOut } from "lucide-react";
import { NavLinks } from "./nav-links";
import { api } from "@/lib/api";
import { disconnectSocket } from "@/lib/socket";

interface SidebarProps {
  role?: "operator" | "admin";
}

export function Sidebar({ role = "operator" }: SidebarProps) {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState(
    role === "admin" ? "admin@pasahero.ph" : "operator@pasahero.ph"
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
      await api.post("/auth/logout");
    } catch {
      // Ignore logout request failures
    } finally {
      localStorage.removeItem("pasahero_token");
      localStorage.removeItem("pasahero_refresh_token");
      localStorage.removeItem("pasahero_user");
      disconnectSocket();
      router.push("/login");
    }
  };

  return (
    <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 z-30 border-r bg-card">
      <div className="flex flex-col flex-1 min-h-0">
        {/* Header Logo */}
        <div className="flex items-center h-16 px-6 border-b gap-3">
          <div className="p-2 bg-primary text-primary-foreground rounded-lg">
            <Bus className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold tracking-tight text-lg">Pasa<span className="text-primary">Hero</span></span>
            <span className="block text-[10px] uppercase font-mono tracking-wider text-muted-foreground">
              {role === "admin" ? "Admin Console" : "Fleet Operator"}
            </span>
          </div>
        </div>

        {/* Navigation list */}
        <div className="flex-1 px-4 py-4 overflow-y-auto">
          <NavLinks role={role} />
        </div>

        {/* Footer info */}
        <div className="p-4 border-t space-y-2">
          <div className="text-xs text-muted-foreground px-2">
            <div>Logged in as:</div>
            <div className="font-semibold text-foreground truncate">
              {userEmail}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-md transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
