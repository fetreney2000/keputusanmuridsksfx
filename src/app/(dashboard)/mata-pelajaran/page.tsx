"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Pencil } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  useSubjects,
  useCreateSubject,
  useUpdateSubject,
  useDeleteSubject,
} from "@/hooks/use-subjects";
import { useAuth } from "@/hooks/use-auth";
import { strings } from "@/lib/i18n/strings";
import { DataTable } from "@/components/tables/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

interface SubjectRow {
  _id: string;
  name: string;
  code: string;
}

export default function SubjectsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { data: subjects, isLoading } = useSubjects();
  const createSubject = useCreateSubject();
  const updateSubject = useUpdateSubject();
  const deleteSubject = useDeleteSubject();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  const columns: ColumnDef<SubjectRow>[] = [
    { accessorKey: "name", header: strings.subjects.name },
    { accessorKey: "code", header: strings.subjects.code },
    {
      id: "actions",
      header: strings.common.actions,
      cell: ({ row }) =>
        isAdmin ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                ...
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => openEdit(row.original)}>
                <Pencil className="mr-2 h-4 w-4" />
                {strings.common.edit}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => handleDelete(row.original._id)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {strings.common.delete}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <span className="text-xs text-muted-foreground">-</span>
        ),
    },
  ];

  function openCreate() {
    setEditId(null);
    setName("");
    setCode("");
    setDialogOpen(true);
  }

  function openEdit(subject: SubjectRow) {
    setEditId(subject._id);
    setName(subject.name);
    setCode(subject.code);
    setDialogOpen(true);
  }

  function handleSave() {
    if (!name || !code) {
      toast.error(strings.errors.validation);
      return;
    }
    if (editId) {
      updateSubject.mutate(
        { id: editId, name, code },
        {
          onSuccess: () => {
            toast.success(strings.subjects.updateSuccess);
            setDialogOpen(false);
          },
          onError: (err) => toast.error(err.message),
        }
      );
    } else {
      createSubject.mutate(
        { name, code },
        {
          onSuccess: () => {
            toast.success(strings.subjects.addSuccess);
            setDialogOpen(false);
          },
          onError: (err) => toast.error(err.message),
        }
      );
    }
  }

  function handleDelete(id: string) {
    if (!confirm(strings.subjects.deleteConfirm)) return;
    deleteSubject.mutate(id, {
      onSuccess: () => toast.success(strings.subjects.deleteSuccess),
      onError: (err) => toast.error(err.message),
    });
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-4"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">{strings.subjects.title}</h2>
        {isAdmin && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            {strings.subjects.add}
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={(subjects as SubjectRow[]) || []}
        searchKey="name"
        searchPlaceholder={strings.common.search}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editId ? strings.subjects.edit : strings.subjects.add}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>{strings.subjects.name}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>{strings.subjects.code}</Label>
              <Input value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {strings.common.cancel}
            </Button>
            <Button onClick={handleSave} disabled={createSubject.isPending || updateSubject.isPending}>
              {strings.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
