import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  Activity,
  Camera,
  MapPin,
  TrendingUp,
  Smartphone,
  Flame,
  Wrench,
  Sparkles,
} from "lucide-react";
import { WavepinLogo } from "@/components/brand/wavepin-logo";

export const metadata: Metadata = {
  title: "Wavepin | Live Signals. Exact Counts.",
  description: "Dual-validated passenger counting, GPS tracking, and expected income prediction for public transit.",
};

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 md:p-10 bg-gradient-to-b from-emerald-50/70 via-background to-background dark:from-zinc-950 dark:to-zinc-900">
      <div className="max-w-4xl w-full text-center space-y-8">
        <div className="flex flex-col items-center space-y-4">
          <WavepinLogo size="lg" showTagline />
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl">
            Dual-validated transit telemetry combining conductor ticketing, YOLOv8 door computer vision, live fleet mapping, and expected income forecasting.
          </p>
        </div>

        {/* Core Portals */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
          <div className="p-5 border rounded-xl bg-card shadow-sm space-y-2 hover:border-emerald-500/50 transition">
            <div className="flex items-center space-x-2 text-primary font-semibold">
              <Activity className="w-5 h-5" />
              <span>Operator Portal</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Live GPS fleet map, CV vs conductor discrepancy feed, and expected income predictor.
            </p>
            <Link
              href="/dashboard"
              className="inline-flex items-center text-xs font-semibold text-primary hover:underline pt-1"
            >
              Open Dashboard <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          <div className="p-5 border rounded-xl bg-card shadow-sm space-y-2 hover:border-emerald-500/50 transition">
            <div className="flex items-center space-x-2 text-primary font-semibold">
              <ShieldCheck className="w-5 h-5" />
              <span>Admin Console</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Role-based user authorization, LTFRB fare matrices, fleet setup, routes, and audit log.
            </p>
            <Link
              href="/users"
              className="inline-flex items-center text-xs font-semibold text-primary hover:underline pt-1"
            >
              Open Admin <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          <div className="p-5 border rounded-xl bg-card shadow-sm space-y-2 hover:border-emerald-500/50 transition">
            <div className="flex items-center space-x-2 text-primary font-semibold">
              <Smartphone className="w-5 h-5" />
              <span>Driver / Conductor</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Large tactile boarding counter, LTFRB fare calculator, boundary remittance & SOS mode.
            </p>
            <Link
              href="/driver"
              className="inline-flex items-center text-xs font-semibold text-primary hover:underline pt-1"
            >
              Open Driver Hub <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </div>

        {/* Feature Highlights Pill Row */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border bg-card">
            <Camera className="w-3.5 h-3.5 text-emerald-500" /> CV Validation
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border bg-card">
            <MapPin className="w-3.5 h-3.5 text-emerald-500" /> Live Route Map
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border bg-card">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> Income Predictor
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border bg-card">
            <Flame className="w-3.5 h-3.5 text-amber-500" /> Vendor Hotspots
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border bg-card">
            <Wrench className="w-3.5 h-3.5 text-amber-500" /> Maintenance & Anti-Overload
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border bg-card">
            <Sparkles className="w-3.5 h-3.5 text-emerald-500" /> AI-Assisted Mode
          </span>
        </div>

        <div>
          <Link
            href="/login"
            className="inline-flex items-center justify-center px-7 py-3 rounded-lg bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition shadow-md"
          >
            Launch Wavepin Demo <ArrowRight className="w-4 h-4 ml-2" />
          </Link>
        </div>
      </div>
    </main>
  );
}
