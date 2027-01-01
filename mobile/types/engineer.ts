import type { AttendanceBreakdown, MaterialItem, ProgressUpdateSummary } from '@/types/admin';
import type { Coordinates, UserRole } from '@/types/auth';

export type AttendanceStatus = 'present' | 'half_day' | 'absent';

export interface LocationSnapshot {
  lat: number;
  lng: number;
  distanceMeters: number;
}

export interface AttendanceRecord {
  _id: string;
  site: string;
  worker: string | { _id: string; name: string; email: string; phone?: string; role?: UserRole };
  date: string;
  status: AttendanceStatus;
  checkInTime: string | null;
  checkOutTime: string | null;
  checkInLocation: LocationSnapshot | null;
  checkOutLocation: LocationSnapshot | null;
  markedBy: string | { _id: string; name: string; role: UserRole };
  createdAt?: string;
}

export interface EngineerSite {
  _id: string;
  name: string;
  location: string;
  coordinates: Coordinates;
  geofenceRadiusMeters: number;
  status: 'active' | 'delayed' | 'completed';
  overallProgress: number;
  materials: MaterialItem[];
  lowStockCount: number;
  attendanceToday: AttendanceBreakdown & { date: string };
}

export interface EngineerSitesResponse {
  success: boolean;
  date: string;
  count: number;
  sites: EngineerSite[];
}

export interface WorkerWithAttendance {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  assignedSite: string | null;
  todayStatus: AttendanceStatus | 'unmarked';
  todayAttendance: AttendanceRecord | null;
}

export interface SiteWorkersResponse {
  success: boolean;
  date: string;
  siteId: string;
  siteName: string;
  count: number;
  workers: WorkerWithAttendance[];
}

export interface MaterialLogItem {
  _id: string;
  site: string;
  engineer: {
    _id: string;
    name: string;
    email: string;
    role: UserRole;
  } | null;
  materialName: string;
  unit: string;
  type: 'received' | 'used';
  quantity: number;
  notes: string;
  createdAt: string;
}

export interface SiteLogsResponse {
  success: boolean;
  siteId: string;
  siteName: string;
  progressUpdates: ProgressUpdateSummary[];
  materialLogs: MaterialLogItem[];
}
