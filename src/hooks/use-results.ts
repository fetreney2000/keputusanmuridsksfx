"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

interface ResultItem {
  _id: string;
  studentId: { _id: string; name: string; mykid: string } | string;
  subjectId: { _id: string; name: string; code: string } | string;
  classId: { _id: string; name: string } | string;
  examName: string;
  score: number;
  grade: string;
  enteredBy: { _id: string; name: string } | string;
  enteredAt: string;
}

export function useResults(filters?: { classId?: string; subjectId?: string; examName?: string }) {
  return useQuery<ResultItem[]>({
    queryKey: ["results", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.classId) params.set("classId", filters.classId);
      if (filters?.subjectId) params.set("subjectId", filters.subjectId);
      if (filters?.examName) params.set("examName", filters.examName);
      const res = await fetch(`/api/results?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mendapatkan keputusan");
      const data = await res.json();
      return data.results;
    },
    staleTime: 30_000,
  });
}

export function useCreateResults() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (results: {
      studentId: string;
      subjectId: string;
      examName: string;
      score: number;
      grade?: string;
      classId: string;
    }[]) => {
      const res = await fetch("/api/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ results }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan keputusan");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["results"] });
    },
  });
}

export function useDeleteResult() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/results/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal memadam keputusan");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["results"] });
    },
  });
}
