"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, Activity, Smartphone, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { WavepinLogo } from "@/components/brand/wavepin-logo";

const DEMO_ACCOUNTS = {
  operator: {
    id: "u-op",
    email: "operator@wavepin.ph",
    firstName: "Juan",
    lastName: "Dela Cruz",
    role: "OPERATOR",
    target: "/dashboard",
  },
  admin: {
    id: "u-admin",
    email: "admin@wavepin.ph",
    firstName: "Maria",
    lastName: "Santos",
    role: "ADMIN",
    target: "/users",
  },
  driver: {
    id: "u-drv1",
    email: "driver@wavepin.ph",
    firstName: "Roberto",
    lastName: "Reyes",
    role: "DRIVER",
    target: "/driver",
  },
} as const;

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("operator@wavepin.ph");
  const [password, setPassword] = useState("PasaHero2024!");
  const [portal, setPortal] = useState<"operator" | "admin" | "driver">("operator");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const launchDemoSession = (preset: "operator" | "admin" | "driver") => {
    const account = DEMO_ACCOUNTS[preset];
    localStorage.setItem("wavepin_demo_mode", "1");
    localStorage.setItem("pasahero_token", `demo-token-${account.role.toLowerCase()}`);
    localStorage.setItem(
      "pasahero_user",
      JSON.stringify({
        id: account.id,
        email: account.email,
        firstName: account.firstName,
        lastName: account.lastName,
        role: account.role,
      })
    );
    router.push(account.target);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email: email.trim(), password });
      const { accessToken, refreshToken, user } = res.data.data;
      localStorage.removeItem("wavepin_demo_mode");
      localStorage.setItem("pasahero_token", accessToken);
      if (refreshToken) {
        localStorage.setItem("pasahero_refresh_token", refreshToken);
      }
      localStorage.setItem("pasahero_user", JSON.stringify(user));

      if (user.role === "ADMIN") {
        router.push("/users");
      } else if (user.role === "DRIVER" || user.role === "CONDUCTOR") {
        router.push("/driver");
      } else {
        router.push("/dashboard");
      }
    } catch (err: any) {
      // If backend is offline (no response), enter smooth Demo Mode automatically
      if (!err?.response) {
        const lower = email.toLowerCase();
        if (lower.includes("admin")) {
          launchDemoSession("admin");
        } else if (lower.includes("driver") || lower.includes("conductor")) {
          launchDemoSession("driver");
        } else {
          launchDemoSession(portal);
        }
        return;
      }
      setError(
        err?.response?.data?.message || "Invalid email or password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-gradient-to-b from-emerald-50/50 via-background to-muted/30 dark:from-zinc-950 dark:to-zinc-900">
      <div className="w-full max-w-md space-y-6 bg-card p-8 rounded-2xl border shadow-lg">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <WavepinLogo size="lg" showTagline />
          </div>
          <h1 className="text-xl font-bold tracking-tight pt-1">Sign in to Wavepin</h1>
          <p className="text-sm text-muted-foreground">
            Role-based access for Operators, Admins, and Drivers
          </p>
        </div>

        {error && (
          <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1 text-left">
            <label className="text-sm font-medium text-foreground" htmlFor="role">
              Portal Role
            </label>
            <select
              id="role"
              value={portal}
              onChange={(e) => {
                const nextPortal = e.target.value as "operator" | "admin" | "driver";
                setPortal(nextPortal);
                setEmail(DEMO_ACCOUNTS[nextPortal].email);
                setPassword("PasaHero2024!");
              }}
              className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="operator">Operator Portal (Fleet, Map & Predictor)</option>
              <option value="admin">Administrator Portal (Users, Fares & Routes)</option>
              <option value="driver">Driver / Conductor Hub (Mobile Counter)</option>
            </select>
          </div>

          <div className="space-y-1 text-left">
            <label className="text-sm font-medium text-foreground" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              placeholder="operator@pasahero.ph"
              className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1 text-left">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground" htmlFor="password">
                Password
              </label>
              <span className="text-xs text-muted-foreground">Demo: PasaHero2024!</span>
            </div>
            <input
              id="password"
              type="password"
              required
              className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-primary text-primary-foreground font-semibold rounded-lg hover:bg-primary/90 transition shadow-sm disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Instant Offline Demo Bar */}
        <div className="pt-4 border-t space-y-2.5">
          <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Instant 1-Click Demo Mode (No DB Required)</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => launchDemoSession("operator")}
              className="flex flex-col items-center gap-1 p-2.5 rounded-lg border bg-muted/40 hover:bg-emerald-500/10 hover:border-emerald-500/40 text-xs font-medium transition"
            >
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>Operator</span>
            </button>
            <button
              type="button"
              onClick={() => launchDemoSession("admin")}
              className="flex flex-col items-center gap-1 p-2.5 rounded-lg border bg-muted/40 hover:bg-emerald-500/10 hover:border-emerald-500/40 text-xs font-medium transition"
            >
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Admin</span>
            </button>
            <button
              type="button"
              onClick={() => launchDemoSession("driver")}
              className="flex flex-col items-center gap-1 p-2.5 rounded-lg border bg-muted/40 hover:bg-emerald-500/10 hover:border-emerald-500/40 text-xs font-medium transition"
            >
              <Smartphone className="w-4 h-4 text-emerald-600" />
              <span>Driver</span>
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          Wavepin v1.0 • Live Signals. Exact Counts.
        </div>
      </div>
    </div>
  );
}
