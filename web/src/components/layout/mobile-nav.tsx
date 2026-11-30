"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Bus } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { NavLinks } from "./nav-links";

interface MobileNavProps {
  role?: "operator" | "admin";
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
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary text-white rounded-lg">
                <Bus className="w-5 h-5" />
              </div>
              <SheetTitle>PasaHero</SheetTitle>
            </div>
          </SheetHeader>
          <div className="px-4 py-6">
            <NavLinks role={role} onItemClick={() => setOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
