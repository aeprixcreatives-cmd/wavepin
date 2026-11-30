import type { Metadata } from "next";
import { Bus, Plus, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Vehicle Fleet Admin",
  description: "Configure fleet hardware, CV cameras, and GPS trackers",
};

export default function AdminVehiclesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fleet Configuration</h1>
          <p className="text-sm text-muted-foreground">
            Hardware provisioning, camera endpoints, and GPS sensor calibration
          </p>
        </div>
        <Button size="sm">
          <Plus className="w-4 h-4 mr-2" /> Register New Bus
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bus className="w-5 h-5 text-primary" />
              <span className="font-semibold">NDB-1024</span>
            </div>
            <Badge variant="default">Online</Badge>
          </div>
          <div className="text-xs space-y-2 text-muted-foreground">
            <div>Model: Hino Poncho 2023</div>
            <div>Seating Capacity: 30</div>
            <div>CV Stream: rtsp://192.168.1.100:8554/cam1</div>
            <div>GPS Device: Teltonika FMB920</div>
          </div>
          <Button variant="outline" size="sm" className="w-full">
            <Settings className="w-3.5 h-3.5 mr-1" /> Configure Sensors
          </Button>
        </div>

        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bus className="w-5 h-5 text-primary" />
              <span className="font-semibold">ABC-5678</span>
            </div>
            <Badge variant="default">Online</Badge>
          </div>
          <div className="text-xs space-y-2 text-muted-foreground">
            <div>Model: ISUZU QKR77</div>
            <div>Seating Capacity: 26</div>
            <div>CV Stream: rtsp://192.168.1.101:8554/cam1</div>
            <div>GPS Device: Teltonika FMB920</div>
          </div>
          <Button variant="outline" size="sm" className="w-full">
            <Settings className="w-3.5 h-3.5 mr-1" /> Configure Sensors
          </Button>
        </div>

        <div className="p-5 border rounded-xl bg-card shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bus className="w-5 h-5 text-primary" />
              <span className="font-semibold">XYZ-9012</span>
            </div>
            <Badge variant="secondary">Standby</Badge>
          </div>
          <div className="text-xs space-y-2 text-muted-foreground">
            <div>Model: Foton Toano</div>
            <div>Seating Capacity: 22</div>
            <div>CV Stream: rtsp://192.168.1.102:8554/cam1</div>
            <div>GPS Device: Sinotrack ST-901</div>
          </div>
          <Button variant="outline" size="sm" className="w-full">
            <Settings className="w-3.5 h-3.5 mr-1" /> Configure Sensors
          </Button>
        </div>
      </div>
    </div>
  );
}
