export type UserRole = "admin" | "operator" | "driver" | "conductor";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phoneNumber?: string;
  assignedVehicleId?: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: UserProfile;
}
