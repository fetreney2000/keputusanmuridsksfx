"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

interface AttendanceItem {
  _id: string;
  studentId: { _id: string; name: string; mykid: string; classId?: string } | string;
  date: string;
  status: "hadir" | "tidak_hadir" | "lewat" | "dikecualikan";
  fetchedAt: string;
}

export function useAttendance(filters?: { studentId?: string; startDate?: string; endDate?: string }) {
  return useQuery<AttendanceItem[]>({
    queryKey: ["attendance", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.studentId) params.set("studentId", filters.studentId);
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

export function useRefreshAttendance() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { studentId: string; startDate?: string; endDate?: string }) => {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal muat semula kehadiran");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
    },
  });
}
