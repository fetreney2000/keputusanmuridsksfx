"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

interface FeedbackItem {
  _id: string;
  studentId: { _id: string; name: string; mykid: string } | string;
  classId: { _id: string; name: string } | string;
  feedbackText: string;
  examName: string;
  enteredBy: { _id: string; name: string } | string;
  enteredAt: string;
}

export function useFeedbacks(filters?: { classId?: string; studentId?: string; examName?: string }) {
  return useQuery<FeedbackItem[]>({
    queryKey: ["feedbacks", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.classId) params.set("classId", filters.classId);
      if (filters?.studentId) params.set("studentId", filters.studentId);
      if (filters?.examName) params.set("examName", filters.examName);
      const res = await fetch(`/api/feedback?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mendapatkan maklum balas");
      const data = await res.json();
      return data.feedbacks;
    },
    staleTime: 30_000,
  });
}

export function useCreateFeedback() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      studentId: string;
      classId: string;
      feedbackText: string;
      examName: string;
    }) => {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal menyimpan maklum balas");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feedbacks"] });
    },
  });
}

export function useDeleteFeedback() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/feedback/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Gagal memadam maklum balas");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["feedbacks"] });
    },
  });
}
