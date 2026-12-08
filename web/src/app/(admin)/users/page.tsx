"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Users, Plus, Search, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DemoRole, useWavepinStore } from "@/stores/demoStore";

export default function UsersPage() {
  const users = useWavepinStore((s) => s.users);
  const addUser = useWavepinStore((s) => s.addUser);
  const updateUser = useWavepinStore((s) => s.updateUser);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | DemoRole>("ALL");
  const [showAdd, setShowAdd] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+63 917 ");
  const [role, setRole] = useState<DemoRole>("DRIVER");

  const filtered = users.filter((u) => {
    const matchSearch =
      !search.trim() ||
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "ALL" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !firstName.trim()) return;
    addUser({
      firstName: firstName.trim(),
      lastName: lastName.trim() || "User",
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      role,
      isActive: true,
    });
    setFirstName("");
    setLastName("");
    setEmail("");
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users & Role Authorization</h1>
          <p className="text-sm text-muted-foreground">
            Manage RBAC accounts across Admin, Operator, Driver, and Conductor roles
          </p>
        </div>
        <Button size="sm" onClick={() => setShowAdd(true)}>
          <Plus className="w-4 h-4 mr-1.5" /> Add User
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            placeholder="Search name or email..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="inline-flex flex-wrap rounded-lg border bg-card p-1 text-xs gap-1">
          {(["ALL", "ADMIN", "OPERATOR", "DRIVER", "CONDUCTOR"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                roleFilter === r
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-xs text-muted-foreground uppercase">
            <tr>
              <th className="text-left p-3.5">User</th>
              <th className="text-left p-3.5">Email</th>
              <th className="text-left p-3.5">Role</th>
              <th className="text-center p-3.5">Status</th>
              <th className="text-right p-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-muted/30 transition">
                <td className="p-3.5 font-medium flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-500" />
                  <span>
                    {u.firstName} {u.lastName}
                  </span>
                </td>
                <td className="p-3.5 text-muted-foreground">{u.email}</td>
                <td className="p-3.5">
                  <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>
                    {u.role}
                  </Badge>
                </td>
                <td className="p-3.5 text-center">
                  <button
                    type="button"
                    onClick={() => updateUser(u.id, { isActive: !u.isActive })}
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                      u.isActive
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                        : "bg-rose-500/10 text-rose-600 border-rose-500/30"
                    }`}
                  >
                    {u.isActive ? "Active" : "Suspended"}
                  </button>
                </td>
                <td className="p-3.5 text-right">
                  <Link
                    href={`/users/${u.id}`}
                    className="inline-flex items-center text-xs font-semibold text-primary hover:underline"
                  >
                    Edit <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-[100] !mt-0 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md bg-card border rounded-xl p-6 space-y-4 shadow-xl"
          >
            <h2 className="text-lg font-bold">Provision New User</h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Input
                required
                placeholder="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
              <Input
                required
                placeholder="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
            <Input
              required
              type="email"
              placeholder="email@wavepin.ph"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as DemoRole)}
                className="h-9 px-2 border rounded-md bg-background text-sm"
              >
                <option value="DRIVER">DRIVER</option>
                <option value="CONDUCTOR">CONDUCTOR</option>
                <option value="OPERATOR">OPERATOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                <CheckCircle2 className="w-4 h-4 mr-1" /> Create Account
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
