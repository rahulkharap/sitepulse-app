export type UserRole = 'admin' | 'engineer' | 'worker';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface SiteSummary {
  _id: string;
  name: string;
  location: string;
  coordinates: Coordinates;
  geofenceRadiusMeters: number;
  status: 'active' | 'delayed' | 'completed';
  overallProgress: number;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  assignedSites: SiteSummary[];
  assignedSite: SiteSummary | null;
  createdAt: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
  user: User;
}

export interface MeResponse {
  success: boolean;
  user: User;
}
