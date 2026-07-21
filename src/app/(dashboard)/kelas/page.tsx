"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, Pencil } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useClasses, useCreateClass, useUpdateClass, useDeleteClass } from "@/hooks/use-classes";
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

interface ClassRow {
  _id: string;
  name: string;
  guruKelasId?: string;
  academicYear: number;
  studentCount?: number;
}

export default function ClassesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { data: classes, isLoading } = useClasses();
  const createClass = useCreateClass();
  const updateClass = useUpdateClass();
  const deleteClass = useDeleteClass();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [academicYear, setAcademicYear] = useState(new Date().getFullYear());

  const columns: ColumnDef<ClassRow>[] = [
    { accessorKey: "name", header: strings.classes.name },
    { accessorKey: "academicYear", header: strings.classes.academicYear },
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
    setAcademicYear(new Date().getFullYear());
    setDialogOpen(true);
  }

  function openEdit(cls: ClassRow) {
    setEditId(cls._id);
    setName(cls.name);
    setAcademicYear(cls.academicYear);
    setDialogOpen(true);
  }

  function handleSave() {
    if (!name || !academicYear) {
      toast.error(strings.errors.validation);
      return;
    }
    if (editId) {
      updateClass.mutate(
        { id: editId, name, academicYear },
        {
          onSuccess: () => {
            toast.success(strings.classes.updateSuccess);
            setDialogOpen(false);
          },
          onError: (err) => toast.error(err.message),
        }
      );
    } else {
      createClass.mutate(
        { name, academicYear },
        {
          onSuccess: () => {
            toast.success(strings.classes.addSuccess);
            setDialogOpen(false);
          },
          onError: (err) => toast.error(err.message),
        }
      );
    }
  }

  function handleDelete(id: string) {
    if (!confirm(strings.classes.deleteConfirm)) return;
    deleteClass.mutate(id, {
      onSuccess: () => toast.success(strings.classes.deleteSuccess),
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
        <h2 className="text-xl font-bold">{strings.classes.title}</h2>
        {isAdmin && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            {strings.classes.add}
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={(classes as ClassRow[]) || []}
        searchKey="name"
        searchPlaceholder={strings.common.search}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editId ? strings.classes.edit : strings.classes.add}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>{strings.classes.name}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>{strings.classes.academicYear}</Label>
              <Input
                type="number"
                value={academicYear}
                onChange={(e) => setAcademicYear(Number(e.target.value))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {strings.common.cancel}
            </Button>
            <Button onClick={handleSave} disabled={createClass.isPending || updateClass.isPending}>
              {strings.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
