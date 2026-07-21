"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

interface Student {
  id: string;
  name: string;
  classId: string;
  [key: string]: unknown;
}

export function useStudents(classId?: string) {
  return useQuery<Student[]>({
    queryKey: ["students", classId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (classId) params.set("classId", classId);
      const res = await fetch(`/api/students?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mendapatkan pelajar");
      const data = await res.json();
      return data.students;
    },
    staleTime: 60_000,
  });
}

export function useStudent(id: string) {
  return useQuery<Student>({
    queryKey: ["students", id],
    queryFn: async () => {
      const res = await fetch(`/api/students/${id}`);
      if (!res.ok) throw new Error("Gagal mendapatkan pelajar");
      const data = await res.json();
      return data.student;
    },
    enabled: !!id,
    staleTime: 60_000,
  });
}

export function useCreateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<Student, "id">) => {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Gagal mencipta pelajar");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
  });
}

export function useUpdateStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...data }: Student) => {
      const res = await fetch(`/api/students/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Gagal mengemaskini pelajar");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
  });
}

export function useDeleteStudent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/students/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Gagal memadam pelajar");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
  });
}