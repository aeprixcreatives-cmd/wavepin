"use client";

import * as React from "react";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NavLinks } from "./nav-links";
import { WavepinLogo } from "@/components/brand/wavepin-logo";

interface MobileNavProps {
  role?: "operator" | "admin" | "driver";
}

export function MobileNav({ role = "operator" }: MobileNavProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="md:hidden fixed bottom-4 right-4 z-40">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className="p-3 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center">
          <Menu className="w-6 h-6" />
          <span className="sr-only">Toggle navigation menu</span>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="p-6 border-b text-left">
            <SheetTitle className="sr-only">Wavepin Navigation</SheetTitle>
            <WavepinLogo
              size="md"
              subtitle={
                role === "admin"
                  ? "Admin Console"
                  : role === "driver"
                  ? "Crew Mobile"
                  : "Fleet Operator"
              }
            />
          </SheetHeader>
          <div className="px-4 py-6">
            <NavLinks role={role} onItemClick={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
