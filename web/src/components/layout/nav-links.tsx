"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MapPin,
  Bus,
  Route,
  Receipt,
  AlertTriangle,
  FileBarChart,
  Users,
  DollarSign,
  Activity,
  History,
  Flame,
  ShieldAlert,
  Wrench,
  Sparkles,
  Smartphone,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavLinksProps {
  role?: "operator" | "admin" | "driver";
  className?: string;
  onItemClick?: () => void;
}

export function NavLinks({ role = "operator", className, onItemClick }: NavLinksProps) {
  const pathname = usePathname();

  const operatorLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/live-map", label: "Live Map", icon: MapPin },
    { href: "/vehicles", label: "Vehicles", icon: Bus },
    { href: "/trips", label: "Trips", icon: Route },
    { href: "/revenue", label: "Income Predictor", icon: Receipt },
    { href: "/alerts", label: "CV Alerts", icon: AlertTriangle },
    { href: "/reports", label: "Reports", icon: FileBarChart },
  ];

  const adminLinks = [
    { href: "/users", label: "Users & Roles", icon: Users },
    { href: "/fare-config", label: "Fare Config", icon: DollarSign },
    { href: "/fleet-config", label: "Fleet Config", icon: Bus },
    { href: "/routes", label: "Routes", icon: Route },
    { href: "/system", label: "System Health", icon: Activity },
    { href: "/audit-log", label: "Audit Log", icon: History },
  ];

  const driverLinks = [
    { href: "/driver", label: "Driver Hub", icon: Smartphone },
  ];

  const roadmapLinks = [
    { href: "/hotspots", label: "Vendor Hotspots", icon: Flame, tag: "Preview" },
    { href: "/enforcer", label: "Officer Monitor", icon: ShieldAlert, tag: "Preview" },
    { href: "/maintenance", label: "Maintenance", icon: Wrench, tag: "Preview" },
    { href: "/ai-assist", label: "AI-Assisted Mode", icon: Sparkles, tag: "Preview" },
  ];

  const primaryLinks =
    role === "admin" ? adminLinks : role === "driver" ? driverLinks : operatorLinks;

  const renderGroup = (
    title: string,
    items: Array<{ href: string; label: string; icon: any; tag?: string }>
  ) => (
    <div className="space-y-0.5">
      <div className="px-3 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </div>
      {items.map((link) => {
        const Icon = link.icon;
        const isActive = pathname === link.href || pathname?.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onItemClick}
            className={cn(
              "flex items-center justify-between px-3 py-1.5 text-[13px] font-medium rounded-lg transition-colors",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <span className="flex items-center gap-2.5 truncate">
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{link.label}</span>
            </span>
            {link.tag && (
              <span
                className={cn(
                  "text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-full shrink-0",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                )}
              >
                {link.tag}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );

  return (
    <nav className={cn("space-y-2.5", className)}>
      {renderGroup(
        role === "admin"
          ? "Admin Console"
          : role === "driver"
          ? "Crew Mobile View"
          : "Core Operations",
        primaryLinks
      )}

      {role !== "driver" &&
        renderGroup("Crew Simulator", [
          { href: "/driver", label: "Driver Hub", icon: Smartphone, tag: "Live" },
        ])}

      {renderGroup("Future Roadmap", roadmapLinks)}
    </nav>
  );
}
