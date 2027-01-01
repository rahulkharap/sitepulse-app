import type { Coordinates, User, UserRole } from '@/types/auth';

export interface MaterialItem {
  _id?: string;
  name: string;
  unit: string;
  stock: number;
  minThreshold: number;
}

export interface AttendanceBreakdown {
  present: number;
  halfDay: number;
  absent: number;
  unmarked: number;
  total: number;
}

export interface ProgressUpdateSummary {
  _id: string;
  site: string;
  engineer: {
    _id: string;
    name: string;
    email: string;
    role: UserRole;
  } | null;
  date: string;
  title: string;
  description: string;
  progressPercent: number;
  photoUrl: string | null;
  createdAt: string;
}

export interface LowStockAlert {
  siteId: string;
  siteName: string;
  materialName: string;
  unit: string;
  stock: number;
  minThreshold: number;
}

export interface DashboardSiteSnapshot {
  site: {
    _id: string;
    name: string;
    location: string;
    coordinates: Coordinates;
    geofenceRadiusMeters: number;
    status: 'active' | 'delayed' | 'completed';
    overallProgress: number;
    engineers: Array<{ _id: string; name: string; email: string; phone: string; role: UserRole }>;
    workerCount: number;
  };
  attendanceToday: AttendanceBreakdown;
  latestProgressUpdate: ProgressUpdateSummary | null;
  materials: MaterialItem[];
}

export interface AdminDashboardResponse {
  success: boolean;
  date: string;
  summary: {
    totalSites: number;
    totalWorkers: number;
    presentToday: number;
    attendanceBreakdown: AttendanceBreakdown;
    lowStockAlertCount: number;
    averageProgress: number;
  };
  lowStockAlerts: LowStockAlert[];
  sites: DashboardSiteSnapshot[];
}

export interface AdminSite {
  _id: string;
  name: string;
  location: string;
  coordinates: Coordinates;
  geofenceRadiusMeters: number;
  status: 'active' | 'delayed' | 'completed';
  overallProgress: number;
  engineers: User[];
  workers: User[];
  materials: MaterialItem[];
  createdAt: string;
}

export interface AdminSitesResponse {
  success: boolean;
  count: number;
  sites: AdminSite[];
}

export interface AdminUsersResponse {
  success: boolean;
  count: number;
  users: User[];
}
