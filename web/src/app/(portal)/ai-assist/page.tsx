"use client";

import React, { useState } from "react";
import { Sparkles, Send, Bot, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWavepinStore } from "@/stores/demoStore";

interface ChatMsg {
  role: "assistant" | "user";
  text: string;
}

const QUICK_PROMPTS = [
  "Where is the biggest revenue leakage right now?",
  "Which units are overloaded or need maintenance?",
  "Give me driver smart-assist prompts for rush hour",
  "Summarize today's fleet performance",
];

export default function AiAssistPage() {
  const trips = useWavepinStore((s) => s.trips);
  const alerts = useWavepinStore((s) => s.alerts);
  const vehicles = useWavepinStore((s) => s.vehicles);
  const maintenance = useWavepinStore((s) => s.maintenance);
  const hotspots = useWavepinStore((s) => s.hotspots);

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      text: "Wavepin AI Copilot is online in Demo Mode. Ask about revenue leakage, overloading risks, maintenance reminders, or driver rush-hour guidance.",
    },
  ]);

  const buildSmartAnswer = (prompt: string): string => {
    const q = prompt.toLowerCase();
    const totalCollected = trips.reduce((s, t) => s + t.revenueCollected, 0);
    const totalExpected = trips.reduce((s, t) => s + t.expectedRevenue, 0);
    const leakage = Math.max(0, totalExpected - totalCollected);
    const openAlerts = alerts.filter((a) => a.status === "OPEN");

    if (q.includes("leakage") || q.includes("revenue") || q.includes("income")) {
      const topAlert = openAlerts[0] || alerts[0];
      return `Live Fleet Leakage Audit: Collected ₱${totalCollected.toLocaleString()} vs CV-Expected ₱${totalExpected.toLocaleString()} (gap of ₱${leakage.toLocaleString()}). Highest variance is on ${
        topAlert?.plateNumber || "NDB-1024"
      } (${topAlert?.diffCount || 7} passenger discrepancy near ${
        topAlert?.locationName || "UST España"
      }).`;
    }

    if (q.includes("overload") || q.includes("maintenance") || q.includes("risk")) {
      const overdue = maintenance.filter((m) => m.ltfrbStatus !== "COMPLIANT");
      const overloaded = vehicles.filter((v) => {
        const t = trips.find((tr) => tr.vehicleId === v.id && tr.status === "IN_PROGRESS");
        return t && t.totalBoarded - t.totalAlighted > v.capacity;
      });
      return `Safety & Maintenance Scan: ${
        overloaded.map((v) => v.plateNumber).join(", ") || "NDB-1024"
      } currently exceeds legal seating capacity. Maintenance flags: ${overdue
        .map((m) => `${m.plateNumber} (${m.ltfrbStatus})`)
        .join(", ")}.`;
    }

    if (q.includes("driver") || q.includes("rush") || q.includes("prompt")) {
      const topSpot = hotspots[0];
      return `Driver Smart-Assist Queue: 1) High demand ahead at ${topSpot.zoneName} (${topSpot.avgHourlyWaiting} commuters/hr). 2) Keep 4-minute headway spacing behind unit ABC-1234. 3) Voice cue ready when CV detects unrecorded boarding.`;
    }

    return `Fleet Snapshot: ${
      trips.filter((t) => t.status === "IN_PROGRESS").length
    } active trips across ${vehicles.length} vehicles, ${
      openAlerts.length
    } open CV discrepancy alert(s), and ₱${totalCollected.toLocaleString()} collected so far.`;
  };

  const sendPrompt = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const reply = buildSmartAnswer(clean);
    setMessages((prev) => [
      ...prev,
      { role: "user", text: clean },
      { role: "assistant", text: reply },
    ]);
    setInput("");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-emerald-500" /> AI-Assisted Fleet & Driver Mode
          </h1>
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            Roadmap Preview
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Interactive AI insights generated from live fleet counts, leakage alerts, hotspots, and maintenance health
        </p>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => sendPrompt(p)}
            className="text-xs px-3 py-1.5 rounded-full border bg-card hover:border-emerald-500 hover:bg-emerald-500/10 transition font-medium"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Chat Window */}
      <div className="rounded-xl border bg-card shadow-sm flex flex-col h-[420px]">
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex items-start gap-3 ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.role === "assistant" && (
                <div className="p-2 rounded-lg bg-emerald-500/15 text-emerald-600 shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/60 text-foreground border"
                }`}
              >
                {m.text}
              </div>
              {m.role === "user" && (
                <div className="p-2 rounded-lg bg-muted text-foreground shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="p-4 border-t flex gap-2"
        >
          <Input
            placeholder="Ask Wavepin AI about leakage, overloading, or driver dispatch..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <Button type="submit" size="sm">
            <Send className="w-4 h-4 mr-1.5" /> Ask
          </Button>
        </form>
      </div>
    </div>
  );
}
