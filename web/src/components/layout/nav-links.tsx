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
  Settings,
  DollarSign,
  Activity,
  History,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavLinksProps {
  role?: "operator" | "admin";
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
    { href: "/revenue", label: "Revenue", icon: Receipt },
    { href: "/alerts", label: "Alerts", icon: AlertTriangle },
    { href: "/reports", label: "Reports", icon: FileBarChart },
  ];

  const adminLinks = [
    { href: "/users", label: "Users", icon: Users },
    { href: "/fare-config", label: "Fare Config", icon: DollarSign },
    { href: "/fleet-config", label: "Fleet Config", icon: Bus },
    { href: "/routes", label: "Routes", icon: Route },
    { href: "/system", label: "System Health", icon: Activity },
    { href: "/audit-log", label: "Audit Log", icon: History },
  ];

  const links = role === "admin" ? adminLinks : operatorLinks;

  return (
    <nav className={cn("space-y-1", className)}>
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = pathname === link.href || pathname?.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onItemClick}
            className={cn(
              "flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="w-4 h-4" />
            <span>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
