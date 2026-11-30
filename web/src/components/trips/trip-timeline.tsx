import React from "react";
import { CheckCircle2, AlertCircle, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TimelineEvent {
  id: string;
  stopName: string;
  time: string;
  boardedManual: number;
  boardedCV: number;
  alightedManual: number;
  alightedCV: number;
  hasDiscrepancy: boolean;
}

const mockEvents: TimelineEvent[] = [
  { id: "e1", stopName: "Cubao Aurora Terminal", time: "08:15 AM", boardedManual: 16, boardedCV: 16, alightedManual: 0, alightedCV: 0, hasDiscrepancy: false },
  { id: "e2", stopName: "Katipunan Flyover", time: "08:28 AM", boardedManual: 8, boardedCV: 8, alightedManual: 2, alightedCV: 2, hasDiscrepancy: false },
  { id: "e3", stopName: "Masinag Junction", time: "08:42 AM", boardedManual: 6, boardedCV: 8, alightedManual: 4, alightedCV: 4, hasDiscrepancy: true },
  { id: "e4", stopName: "Antipolo Triangle Mall", time: "08:58 AM", boardedManual: 2, boardedCV: 2, alightedManual: 10, alightedCV: 10, hasDiscrepancy: false },
];

export function TripTimeline() {
  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-muted">
      {mockEvents.map((event) => (
        <div key={event.id} className="relative flex items-start justify-between gap-4">
          <div className="absolute -left-6 top-1">
            {event.hasDiscrepancy ? (
              <div className="h-5 w-5 rounded-full bg-amber-500 text-white flex items-center justify-center ring-4 ring-background">
                <AlertCircle className="w-3.5 h-3.5" />
              </div>
            ) : (
              <div className="h-5 w-5 rounded-full bg-primary text-white flex items-center justify-center ring-4 ring-background">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm">{event.stopName}</span>
              <span className="text-xs text-muted-foreground">{event.time}</span>
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-4">
              <span>
                Boarded: <strong>{event.boardedManual}</strong> manual /{" "}
                <strong className={event.hasDiscrepancy ? "text-amber-600" : ""}>
                  {event.boardedCV}
                </strong>{" "}
                CV
              </span>
              <span>
                Alighted: <strong>{event.alightedManual}</strong>
              </span>
            </div>
          </div>

          <div>
            {event.hasDiscrepancy ? (
              <Badge variant="destructive" className="text-[10px]">
                Discrepancy (+{event.boardedCV - event.boardedManual})
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-[10px]">
                Verified
              </Badge>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
