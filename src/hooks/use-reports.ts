"use client";

import { useQuery } from "@tanstack/react-query";

interface ReportData {
  reportType: string;
  data: Record<string, unknown>[];
}

export function useReports(filters?: {
  reportType?: string;
  classId?: string;
  startDate?: string;
  endDate?: string;
}) {
  return useQuery<ReportData>({
    queryKey: ["reports", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.reportType) params.set("reportType", filters.reportType);
      if (filters?.classId) params.set("classId", filters.classId);
      if (filters?.startDate) params.set("startDate", filters.startDate);
      if (filters?.endDate) params.set("endDate", filters.endDate);
      const res = await fetch(`/api/reports?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal menjana laporan");
      return res.json();
    },
    enabled: false,
    staleTime: 0,
  });
}
