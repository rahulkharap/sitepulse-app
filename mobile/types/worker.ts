import type { SiteSummary, UserRole } from '@/types/auth';
import type { AttendanceRecord, AttendanceStatus, LocationSnapshot } from '@/types/engineer';

export interface WorkerSiteResponse {
  success: boolean;
  date?: string;
  site: SiteSummary | null;
  todayAttendance: AttendanceRecord | null;
  message?: string;
}

export interface WorkerHistoryItem {
  _id: string;
  site: {
    _id: string;
    name: string;
    location: string;
  } | null;
  worker: string;
  date: string;
  status: AttendanceStatus;
  checkInTime: string | null;
  checkOutTime: string | null;
  checkInLocation: LocationSnapshot | null;
  checkOutLocation: LocationSnapshot | null;
  markedBy: {
    _id: string;
    name: string;
    role: UserRole;
  } | null;
  createdAt?: string;
}

export interface WorkerHistoryResponse {
  success: boolean;
  count: number;
  attendance: WorkerHistoryItem[];
}
