"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bus } from "lucide-react";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("operator@pasahero.ph");
  const [password, setPassword] = useState("PasaHero2024!");
  const [portal, setPortal] = useState("operator");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email: email.trim(), password });
      const { accessToken, refreshToken, user } = res.data.data;
      localStorage.setItem("pasahero_token", accessToken);
      if (refreshToken) {
        localStorage.setItem("pasahero_refresh_token", refreshToken);
      }
      localStorage.setItem("pasahero_user", JSON.stringify(user));

      if (user.role === "ADMIN") {
        router.push("/users");
      } else {
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Invalid email or password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-muted/30">
      <div className="w-full max-w-md space-y-6 bg-card p-8 rounded-xl border shadow-sm">
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 rounded-xl bg-primary/10 text-primary mb-2">
            <Bus className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Sign in to PasaHero</h1>
          <p className="text-sm text-muted-foreground">
            Enter your credentials to access the monitoring dashboard
          </p>
        </div>

        {error && (
          <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
              <Link href="#" className="text-xs text-primary hover:underline">
                Forgot password?
              </Link>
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

          <div className="space-y-1 text-left">
            <label className="text-sm font-medium text-foreground" htmlFor="role">
              Login Portal
            </label>
            <select
              id="role"
              value={portal}
              onChange={(e) => {
                const nextPortal = e.target.value;
                setPortal(nextPortal);
                if (email === "operator@pasahero.ph" || email === "admin@pasahero.ph" || !email) {
                  setEmail(nextPortal === "admin" ? "admin@pasahero.ph" : "operator@pasahero.ph");
                  setPassword("PasaHero2024!");
                }
              }}
              className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="operator">Operator Portal</option>
              <option value="admin">Administrator Portal</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-primary text-white font-medium rounded-md hover:bg-primary/90 transition shadow-sm disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="text-center text-xs text-muted-foreground">
          PasaHero v0.1.0 • Public Transport Passenger Monitoring
        </div>
      </div>
    </div>
  );
}
