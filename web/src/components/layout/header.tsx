"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Moon, Sun, Sparkles } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getSocket } from "@/lib/socket";
import { useWavepinStore } from "@/stores/demoStore";

interface HeaderProps {
  role?: "operator" | "admin" | "driver";
}

export function Header({ role = "operator" }: HeaderProps) {
  const router = useRouter();
  const alerts = useWavepinStore((s) => s.alerts);
  const openAlertCount = alerts.filter((a) => a.status === "OPEN").length;

  const [isConnected, setIsConnected] = useState(false);
  const [isDemo, setIsDemo] = useState(true);
  const [isDark, setIsDark] = useState(false);
  const [userName, setUserName] = useState(
    role === "admin" ? "Maria Santos" : role === "driver" ? "Roberto Reyes" : "Juan Dela Cruz"
  );
  const [initials, setInitials] = useState(
    role === "admin" ? "MS" : role === "driver" ? "RR" : "JD"
  );

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
    const demoFlag = localStorage.getItem("wavepin_demo_mode") === "1";
    setIsDemo(demoFlag);

    try {
      const raw = localStorage.getItem("pasahero_user");
      if (raw) {
        const user = JSON.parse(raw);
        if (user?.firstName || user?.lastName) {
          const full = `${user.firstName || ""} ${user.lastName || ""}`.trim();
          setUserName(full);
          setInitials(
            `${(user.firstName?.[0] || "").toUpperCase()}${(user.lastName?.[0] || "").toUpperCase()}` ||
              "WP"
          );
        }
      }
    } catch {
      // Ignore parse errors
    }

    if (demoFlag) return;

    const socket = getSocket();
    setIsConnected(socket.connected);

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  const switchDemoPortal = (nextRole: "OPERATOR" | "ADMIN" | "DRIVER") => {
    if (!isDemo) return;
    const map = {
      OPERATOR: {
        id: "u-op",
        email: "operator@wavepin.ph",
        firstName: "Juan",
        lastName: "Dela Cruz",
        path: "/dashboard",
      },
      ADMIN: {
        id: "u-admin",
        email: "admin@wavepin.ph",
        firstName: "Maria",
        lastName: "Santos",
        path: "/users",
      },
      DRIVER: {
        id: "u-drv1",
        email: "driver@wavepin.ph",
        firstName: "Roberto",
        lastName: "Reyes",
        path: "/driver",
      },
    }[nextRole];

    localStorage.setItem(
      "pasahero_user",
      JSON.stringify({
        id: map.id,
        email: map.email,
        firstName: map.firstName,
        lastName: map.lastName,
        role: nextRole,
      })
    );
    setUserName(`${map.firstName} ${map.lastName}`);
    setInitials(`${map.firstName[0]}${map.lastName[0]}`);
    router.push(map.path);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 md:px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 md:block hidden">
          Live Signals. Exact Counts.
        </h2>

        {/* Demo Portal Switcher */}
        {isDemo && (
          <div className="hidden lg:inline-flex items-center rounded-lg border bg-muted/50 p-0.5 text-[11px]">
            {(["OPERATOR", "ADMIN", "DRIVER"] as const).map((r) => {
              const active = role.toUpperCase() === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => switchDemoPortal(r)}
                  className={`px-2.5 py-1 rounded-md font-medium transition ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {r === "DRIVER" ? "Driver" : r === "ADMIN" ? "Admin" : "Operator"}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Status Indicator */}
        {isDemo ? (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <Sparkles className="w-3 h-3" />
            <span>Demo Live</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                isConnected ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
              }`}
            />
            <span className="text-muted-foreground hidden sm:inline">
              {isConnected ? "Telemetry Live" : "Offline"}
            </span>
          </div>
        )}

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          title="Toggle Light / Dark Mode"
          className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Alerts quick bell */}
        <Link
          href="/alerts"
          className="relative p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition"
        >
          <Bell className="w-4 h-4" />
          {openAlertCount > 0 && (
            <span className="absolute top-1 right-1 h-4 min-w-[16px] px-1 rounded-full bg-rose-600 text-[9px] font-bold text-white flex items-center justify-center">
              {openAlertCount}
            </span>
          )}
        </Link>

        {/* User avatar */}
        <div className="flex items-center gap-2 pl-2 border-l">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold text-xs">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="text-xs hidden sm:block">
            <div className="font-semibold">{userName}</div>
            <div className="text-[10px] text-muted-foreground capitalize">{role}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
