import type { Metadata } from "next";
import Link from "next/link";
import { UserPlus, Filter, Shield, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "User Management | Admin",
  description: "Manage operators, drivers, conductors, and administrators",
};

const usersMock = [
  { id: "usr-01", name: "Eduardo Santos", email: "admin@pasahero.ph", role: "admin", status: "active", assignedVehicle: "All" },
  { id: "usr-02", name: "Maria Clara", email: "operator1@pasahero.ph", role: "operator", status: "active", assignedVehicle: "Fleet North" },
  { id: "usr-03", name: "Juan Dela Cruz", email: "juan.dc@pasahero.ph", role: "driver", status: "active", assignedVehicle: "NDB-1024" },
  { id: "usr-04", name: "Pedro Penduko", email: "pedro.p@pasahero.ph", role: "conductor", status: "active", assignedVehicle: "NDB-1024" },
];

export default function UsersAdminPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
          <p className="text-sm text-muted-foreground">
            Configure system access for operators, drivers, conductors, and administrators
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 mr-2" /> Filter
          </Button>
          <Button size="sm">
            <UserPlus className="w-4 h-4 mr-2" /> Add User
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="p-4 border-b">
          <input
            type="search"
            placeholder="Search users by name, email, or role..."
            className="w-full max-w-sm px-3 py-2 text-sm border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground text-xs uppercase">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Assigned Vehicle</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {usersMock.map((u) => (
                <tr key={u.id} className="hover:bg-muted/30 transition">
                  <td className="px-4 py-3">
                    <div className="font-medium text-foreground">{u.name}</div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="capitalize font-mono text-xs px-2 py-1 bg-muted rounded">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{u.assignedVehicle}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">
                      {u.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/users/${u.id}`}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Edit User
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
