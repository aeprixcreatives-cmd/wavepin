"use client";

import React, { useState } from "react";
import { DollarSign, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useWavepinStore } from "@/stores/demoStore";

export default function FareConfigPage() {
  const fareConfigs = useWavepinStore((s) => s.fareConfigs);
  const routes = useWavepinStore((s) => s.routes);
  const updateFareConfig = useWavepinStore((s) => s.updateFareConfig);
  const [savedId, setSavedId] = useState<string | null>(null);

  const handleSave = (id: string) => {
    setSavedId(id);
    setTimeout(() => setSavedId(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <DollarSign className="w-6 h-6 text-emerald-500" /> LTFRB Fare Matrices
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure base fares and per-km rates — changes recalculate the Expected Income Predictor automatically
        </p>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-xs text-muted-foreground uppercase">
            <tr>
              <th className="text-left p-3.5">Route</th>
              <th className="text-left p-3.5">Vehicle Type</th>
              <th className="text-left p-3.5">Class</th>
              <th className="text-left p-3.5">Base Fare (₱)</th>
              <th className="text-left p-3.5">Base Dist (km)</th>
              <th className="text-left p-3.5">Per-Km (₱)</th>
              <th className="text-right p-3.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {fareConfigs.map((fc) => {
              const route = routes.find((r) => r.id === fc.routeId);
              return (
                <tr key={fc.id}>
                  <td className="p-3.5 font-medium">{route?.code || fc.routeId}</td>
                  <td className="p-3.5 text-xs text-muted-foreground">{fc.vehicleType}</td>
                  <td className="p-3.5">
                    <Badge variant={fc.fareType === "REGULAR" ? "default" : "secondary"}>
                      {fc.fareType}
                    </Badge>
                  </td>
                  <td className="p-3.5 w-28">
                    <Input
                      type="number"
                      step="0.5"
                      value={fc.baseFare}
                      onChange={(e) =>
                        updateFareConfig(fc.id, { baseFare: Number(e.target.value) || 0 })
                      }
                    />
                  </td>
                  <td className="p-3.5 w-28">
                    <Input
                      type="number"
                      step="0.5"
                      value={fc.baseDistanceKm}
                      onChange={(e) =>
                        updateFareConfig(fc.id, { baseDistanceKm: Number(e.target.value) || 1 })
                      }
                    />
                  </td>
                  <td className="p-3.5 w-28">
                    <Input
                      type="number"
                      step="0.1"
                      value={fc.perKmRate}
                      onChange={(e) =>
                        updateFareConfig(fc.id, { perKmRate: Number(e.target.value) || 0 })
                      }
                    />
                  </td>
                  <td className="p-3.5 text-right">
                    <Button size="sm" variant="outline" onClick={() => handleSave(fc.id)}>
                      {savedId === fc.id ? (
                        <span className="text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Saved
                        </span>
                      ) : (
                        "Apply"
                      )}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
