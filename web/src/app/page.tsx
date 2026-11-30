import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bus, ShieldCheck, Activity } from "lucide-react";

export const metadata: Metadata = {
  title: "Welcome | PasaHero",
  description: "Dual-validated passenger counting system",
};

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-gradient-to-b from-blue-50 to-white dark:from-slate-950 dark:to-slate-900">
      <div className="max-w-2xl text-center space-y-6">
        <div className="flex items-center justify-center space-x-3">
          <div className="p-3 bg-primary text-white rounded-xl shadow-lg">
            <Bus className="w-8 h-8" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-foreground">
            Pasa<span className="text-primary">Hero</span>
          </h1>
        </div>
        <p className="text-lg text-muted-foreground">
          Dual-validated passenger monitoring system combining manual conductor inputs and Computer Vision verification for public transit.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 text-left">
          <div className="p-5 border rounded-lg bg-card shadow-sm space-y-2">
            <div className="flex items-center space-x-2 text-primary font-semibold">
              <Activity className="w-5 h-5" />
              <span>Operator Dashboard</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Monitor live fleets, verify passenger counts, inspect route revenues, and manage discrepancy alerts.
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center text-sm font-medium text-primary hover:underline pt-2"
            >
              Go to Dashboard <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          <div className="p-5 border rounded-lg bg-card shadow-sm space-y-2">
            <div className="flex items-center space-x-2 text-primary font-semibold">
              <ShieldCheck className="w-5 h-5" />
              <span>Admin Console</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Manage system users, fare configurations, vehicle fleets, routes, and inspect audit logs.
            </p>
            <Link
              href="/users"
              className="inline-flex items-center text-sm font-medium text-primary hover:underline pt-2"
            >
              Go to Admin <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
        </div>

        <div className="pt-6">
          <Link
            href="/login"
            className="inline-flex items-center justify-center px-6 py-3 rounded-md bg-primary text-white font-medium hover:bg-primary/90 transition shadow"
          >
            Sign In to Account
          </Link>
        </div>
      </div>
    </main>
  );
}
