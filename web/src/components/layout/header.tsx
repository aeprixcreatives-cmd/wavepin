"use client";

import Link from "next/link";
import { Bell, Wifi, WifiOff, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface HeaderProps {
  role?: "operator" | "admin";
}

export function Header({ role = "operator" }: HeaderProps) {
  // Simulated socket connection status
  const isConnected = true;

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/95 px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-3">
        <h2 className="text-sm font-medium text-muted-foreground md:block hidden">
          Dual-Validated Passenger Monitoring
        </h2>
      </div>

      <div className="flex items-center gap-4">
        {/* Socket live telemetry indicator */}
        <div className="flex items-center gap-1.5 text-xs">
          {isConnected ? (
            <>
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-muted-foreground hidden sm:inline">Telemetry Live</span>
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              <span className="text-rose-500 hidden sm:inline">Disconnected</span>
            </>
          )}
        </div>

        {/* Alerts quick bell */}
        <Link
          href="/alerts"
          className="relative p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full transition"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-background" />
        </Link>

        {/* User avatar */}
        <div className="flex items-center gap-2 pl-2 border-l">
          <Avatar className="h-8 w-8">
            <AvatarFallback>{role === "admin" ? "AD" : "OP"}</AvatarFallback>
          </Avatar>
          <div className="text-xs hidden sm:block">
            <div className="font-semibold">{role === "admin" ? "Admin" : "Operator"}</div>
            <div className="text-[10px] text-muted-foreground capitalize">{role}</div>
          </div>
        </div>
      </div>
    </header>
  );
}
