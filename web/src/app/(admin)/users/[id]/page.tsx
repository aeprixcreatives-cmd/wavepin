import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, User, Shield, Mail, Key } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "User Profile | Admin",
  description: "View and edit user profile and access controls",
};

export default function UserDetailPage({
  params,
}: {
  params: { id: string };
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/users">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Users
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Profile #{params.id}</h1>
          <p className="text-sm text-muted-foreground">Manage user permissions and assigned assets</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 border rounded-xl bg-card shadow-sm space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <User className="w-4 h-4 text-primary" /> Profile Details
          </h2>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Full Name</label>
              <input
                type="text"
                defaultValue="Juan Dela Cruz"
                className="w-full mt-1 px-3 py-2 border rounded-md text-sm bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Email</label>
              <input
                type="email"
                defaultValue="juan.dc@pasahero.ph"
                className="w-full mt-1 px-3 py-2 border rounded-md text-sm bg-background"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Role</label>
              <select className="w-full mt-1 px-3 py-2 border rounded-md text-sm bg-background">
                <option value="driver">Driver</option>
                <option value="conductor">Conductor</option>
                <option value="operator">Operator</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Assigned Vehicle</label>
              <input
                type="text"
                defaultValue="NDB-1024"
                className="w-full mt-1 px-3 py-2 border rounded-md text-sm bg-background"
              />
            </div>
          </div>
          <div className="pt-2">
            <Button size="sm">Save Changes</Button>
          </div>
        </div>

        <div className="p-6 border rounded-xl bg-card shadow-sm space-y-4">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Key className="w-4 h-4 text-primary" /> Security & Passwords
          </h2>
          <p className="text-xs text-muted-foreground">
            Send password reset instructions or revoke mobile app sessions.
          </p>
          <div className="space-y-3 pt-2">
            <Button variant="outline" size="sm" className="w-full justify-start">
              <Mail className="w-4 h-4 mr-2" /> Send Password Reset Email
            </Button>
            <Button variant="outline" size="sm" className="w-full justify-start text-rose-600 hover:text-rose-700">
              <Shield className="w-4 h-4 mr-2" /> Terminate Active Sessions
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
