import React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { AuthGuard } from "@/components/auth/auth-guard";

export default function OperatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard allowedRoles={["OPERATOR", "ADMIN"]}>
      <div className="flex min-h-screen bg-muted/20">
        <Sidebar role="operator" />
        <div className="flex flex-1 flex-col md:pl-64">
          <Header role="operator" />
          <main className="flex-1 p-6 md:p-8 space-y-6">
            {children}
          </main>
          <MobileNav role="operator" />
        </div>
      </div>
    </AuthGuard>
  );
}
