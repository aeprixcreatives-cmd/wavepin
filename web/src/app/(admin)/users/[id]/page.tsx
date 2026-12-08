"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DemoRole, useWavepinStore } from "@/stores/demoStore";

export default function UserDetailPage({ params }: { params: { id: string } }) {
  const users = useWavepinStore((s) => s.users);
  const updateUser = useWavepinStore((s) => s.updateUser);

  const user = users.find((u) => u.id === params.id) || users[0];
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [phone, setPhone] = useState(user.phone);
  const [role, setRole] = useState<DemoRole>(user.role);
  const [isActive, setIsActive] = useState(user.isActive);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateUser(user.id, { firstName, lastName, phone, role, isActive });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Link href="/users" className="p-2 border rounded-lg hover:bg-muted transition">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {user.firstName} {user.lastName}
          </h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>

      {saved && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> User permissions & profile updated.
        </div>
      )}

      <form onSubmit={handleSave} className="p-6 rounded-xl border bg-card space-y-4 shadow-sm">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1">First Name</label>
            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Last Name</label>
            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1">Phone</label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium block mb-1">Authorized Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as DemoRole)}
              className="w-full h-9 px-3 border rounded-md bg-background text-sm"
            >
              <option value="ADMIN">ADMIN</option>
              <option value="OPERATOR">OPERATOR</option>
              <option value="DRIVER">DRIVER</option>
              <option value="CONDUCTOR">CONDUCTOR</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm pt-1">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="accent-emerald-600"
          />
          <span>Account Active (can log in and emit telemetry)</span>
        </label>

        <div className="pt-2 flex justify-end">
          <Button type="submit" size="sm">
            Save Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
