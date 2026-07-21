const BASE_URL = process.env.ATTENDANCE_API_BASE_URL || "";
const API_KEY = process.env.ATTENDANCE_API_KEY || "";

export interface ExternalAttendanceRecord {
  id: string;
  studentId: string;
  studentName: string | null;
  classId: string;
  className: string | null;
  date: string;
  status: string;
  method: string;
  recordedBy: string;
  recordedAt: string;
}

export interface ExternalStudent {
  id: string;
  studentName: string;
  sex: "L" | "P";
  classId: string;
  className: string | null;
  qrCode: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ExternalClass {
  id: string;
  name: string;
  guruKelasId: string;
  createdAt: string;
  updatedAt: string;
  studentCount: number;
}

export interface TodaySummary {
  date: string;
  totalStudents: number;
  totalHadir: number;
  totalTidakHadir: number;
  attendancePercentage: number;
  perClass: {
    classId: string;
    className: string;
    total: number;
    hadir: number;
    tidakHadir: number;
    percentage: number;
  }[];
  absentList: {
    id: string;
    name: string;
    sex: string;
  }[];
}

export interface StatsResponse {
  range: { from: string; to: string };
  totalStudents: number;
  days: {
    date: string;
    hadir: number;
    tidakHadir: number;
    percentage: number;
  }[];
  totalRecords: number;
}

interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

async function apiFetch<T>(path: string, params?: Record<string, string>): Promise<T> {
  if (!BASE_URL || !API_KEY) {
    throw new Error("ATTENDANCE_API_BASE_URL and ATTENDANCE_API_KEY must be configured");
  }

  const url = new URL(`${BASE_URL}${path}`);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v) url.searchParams.set(k, v);
    }
  }

  const res = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Attendance API ${res.status}: ${body}`);
  }

  return res.json();
}

export async function fetchAttendanceRecords(params: {
  classId?: string;
  studentId?: string;
  date?: string;
  from?: string;
  to?: string;
  includeAbsent?: boolean;
  page?: string;
  limit?: string;
}): Promise<{ data: ExternalAttendanceRecord[]; pagination: PaginationInfo }> {
  return apiFetch("/attendance", params as Record<string, string>);
}

export async function fetchTodaySummary(classId?: string): Promise<TodaySummary> {
  const params: Record<string, string> = {};
  if (classId) params.classId = classId;
  return apiFetch("/attendance/today", params);
}

export async function fetchAttendanceStats(params: {
  type?: string;
  classId?: string;
  from?: string;
  to?: string;
}): Promise<StatsResponse> {
  return apiFetch("/attendance/stats", params as Record<string, string>);
}

export async function fetchExternalStudents(params?: {
  classId?: string;
  active?: string;
  page?: string;
  limit?: string;
}): Promise<{ data: ExternalStudent[]; pagination: PaginationInfo }> {
  return apiFetch("/students", params as Record<string, string>);
}

export async function fetchExternalClasses(): Promise<{ data: ExternalClass[] }> {
  return apiFetch("/classes");
}
