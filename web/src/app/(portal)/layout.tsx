"use client";

import React, { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { AuthGuard } from "@/components/auth/auth-guard";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const [navRole, setNavRole] = useState<"operator" | "admin" | "driver">("operator");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("pasahero_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        const r = String(parsed?.role || "").toUpperCase();
        if (r === "ADMIN") setNavRole("admin");
        else if (r === "DRIVER" || r === "CONDUCTOR") setNavRole("driver");
        else setNavRole("operator");
      }
    } catch {
      // Keep default
    }
  }, []);

  return (
    <AuthGuard allowedRoles={["ADMIN", "OPERATOR", "DRIVER", "CONDUCTOR"]}>
      <div className="flex min-h-screen bg-muted/20">
        <Sidebar role={navRole} />
        <div className="flex flex-1 flex-col md:pl-64">
          <Header role={navRole} />
          <main className="flex-1 p-6 md:p-8 space-y-6">{children}</main>
          <MobileNav role={navRole} />
        </div>
      </div>
    </AuthGuard>
  );
}
