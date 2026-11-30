import type { Metadata } from "next";
import Link from "next/link";
import { Bus } from "lucide-react";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to PasaHero passenger monitoring system",
};

export default function LoginPage() {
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

        <form className="space-y-4">
          <div className="space-y-1 text-left">
            <label className="text-sm font-medium text-foreground" htmlFor="email">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              placeholder="operator@pasahero.ph"
              className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              defaultValue="operator@pasahero.ph"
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
              className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              defaultValue="password"
            />
          </div>

          <div className="space-y-1 text-left">
            <label className="text-sm font-medium text-foreground" htmlFor="role">
              Login Portal
            </label>
            <select
              id="role"
              className="w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="operator">Operator Portal</option>
              <option value="admin">Administrator Portal</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 bg-primary text-white font-medium rounded-md hover:bg-primary/90 transition shadow-sm"
          >
            Sign In
          </button>
        </form>

        <div className="text-center text-xs text-muted-foreground">
          PasaHero v0.1.0 • Public Transport Passenger Monitoring
        </div>
      </div>
    </div>
  );
}
