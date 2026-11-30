import React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { AuthGuard } from "@/components/auth/auth-guard";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard allowedRoles={["ADMIN"]}>
      <div className="flex min-h-screen bg-muted/20">
        <Sidebar role="admin" />
        <div className="flex flex-1 flex-col md:pl-64">
          <Header role="admin" />
          <main className="flex-1 p-6 md:p-8 space-y-6">
            {children}
          </main>
          <MobileNav role="admin" />
        </div>
      </div>
    </AuthGuard>
  );
}
