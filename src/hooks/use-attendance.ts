"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

interface AttendancePopulatedStudent {
  _id: string;
  name: string;
  mykid: string;
  classId?: string;
}

interface AttendanceItem {
  _id: string;
  studentId: AttendancePopulatedStudent | string;
  date: string;
  status: "hadir" | "tidak_hadir" | "lewat" | "dikecualikan";
  method?: string;
  fetchedAt: string;
}

interface TodaySummary {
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

interface StatsDay {
  date: string;
  hadir: number;
  tidakHadir: number;
  percentage: number;
}

interface AttendanceStats {
  range: { from: string; to: string };
  totalStudents: number;
  days: StatsDay[];
  totalRecords: number;
}

export function useAttendance(filters?: {
  studentId?: string;
  classId?: string;
  startDate?: string;
  endDate?: string;
}) {
  return useQuery<AttendanceItem[]>({
    queryKey: ["attendance", "records", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("mode", "records");
      if (filters?.studentId) params.set("studentId", filters.studentId);
      if (filters?.classId) params.set("classId", filters.classId);
      if (filters?.startDate) params.set("startDate", filters.startDate);
      if (filters?.endDate) params.set("endDate", filters.endDate);
      const res = await fetch(`/api/attendance?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mendapatkan kehadiran");
      const data = await res.json();
      return data.attendance;
    },
    staleTime: 60_000,
  });
}

export function useTodayAttendance(classId?: string) {
  return useQuery<TodaySummary>({
    queryKey: ["attendance", "today", classId],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("mode", "today");
      if (classId) params.set("classId", classId);
      const res = await fetch(`/api/attendance?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mendapatkan kehadiran hari ini");
      const data = await res.json();
      return data.today;
    },
    staleTime: 60_000,
  });
}

export function useAttendanceStats(filters?: {
  type?: string;
  classId?: string;
  from?: string;
  to?: string;
}) {
  return useQuery<AttendanceStats>({
    queryKey: ["attendance", "stats", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set("mode", "stats");
      if (filters?.type) params.set("type", filters.type);
      if (filters?.classId) params.set("classId", filters.classId);
      if (filters?.from) params.set("startDate", filters.from);
      if (filters?.to) params.set("endDate", filters.to);
      const res = await fetch(`/api/attendance?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mendapatkan statistik kehadiran");
      const data = await res.json();
      return data.stats;
    },
    staleTime: 60_000,
  });
}

export function useSyncAttendance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      classId?: string;
      studentId?: string;
      startDate?: string;
      endDate?: string;
    }) => {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyegerakkan kehadiran");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
    },
  });
}
