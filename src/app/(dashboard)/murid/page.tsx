"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Trash2, Pencil, Eye, FileSpreadsheet, FileDown } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useStudents, useCreateStudent, useUpdateStudent, useDeleteStudent } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useSubjects } from "@/hooks/use-subjects";
import { useAuth } from "@/hooks/use-auth";
import { strings } from "@/lib/i18n/strings";
import { DataTable } from "@/components/tables/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportToExcel } from "@/lib/exports/excel";
import { exportToPDF } from "@/lib/exports/pdf";
import { toast } from "sonner";

interface StudentRow {
  _id: string;
  name: string;
  mykid: string;
  sex: "L" | "P";
  classId: { _id: string; name: string } | string;
  subjectIds: { _id: string; name: string; code: string }[] | string[];
}

export default function StudentsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { data: students, isLoading } = useStudents();
  const { data: classes } = useClasses();
  const { data: subjects } = useSubjects();
  const createStudent = useCreateStudent();
  const updateStudent = useUpdateStudent();
  const deleteStudent = useDeleteStudent();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [mykid, setMykid] = useState("");
  const [sex, setSex] = useState<"L" | "P">("L");
  const [classId, setClassId] = useState("");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [filterClassId, setFilterClassId] = useState<string>("all");

  const getClassName = (c: StudentRow["classId"]) =>
    typeof c === "object" && c !== null ? (c as { name: string }).name : "-";

  const getSubjectCount = (s: StudentRow["subjectIds"]) =>
    Array.isArray(s) ? s.length : 0;

  const filteredStudents =
    filterClassId === "all"
      ? students
      : students?.filter((s) => {
          const raw = s as unknown as StudentRow;
          const cid = typeof raw.classId === "object" ? raw.classId._id : raw.classId;
          return cid === filterClassId;
        });

  const columns: ColumnDef<StudentRow>[] = [
    {
      accessorKey: "name",
      header: strings.students.name,
    },
    {
      accessorKey: "mykid",
      header: strings.students.mykid,
    },
    {
      accessorKey: "sex",
      header: strings.students.sex,
      cell: ({ row }) => (row.original.sex === "L" ? strings.common.male : strings.common.female),
    },
    {
      id: "class",
      header: strings.students.class,
      cell: ({ row }) => getClassName(row.original.classId),
    },
    {
      id: "subjectCount",
      header: strings.students.subjects,
      cell: ({ row }) => (
        <Badge variant="secondary">{getSubjectCount(row.original.subjectIds)}</Badge>
      ),
    },
    {
      id: "actions",
      header: strings.common.actions,
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              ...
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/murid/${row.original._id}`)}>
              <Eye className="mr-2 h-4 w-4" />
              {strings.common.view}
            </DropdownMenuItem>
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
      ),
    },
  ];

  function openCreate() {
    setEditId(null);
    setName("");
    setMykid("");
    setSex("L");
    setClassId("");
    setSelectedSubjects([]);
    setDialogOpen(true);
  }

  function openEdit(student: StudentRow) {
    setEditId(student._id);
    setName(student.name);
    setMykid(student.mykid);
    setSex(student.sex);
    setClassId(typeof student.classId === "object" ? student.classId._id : (student.classId as string));
    setSelectedSubjects(
      Array.isArray(student.subjectIds)
        ? student.subjectIds.map((s) => (typeof s === "object" ? s._id : s))
        : []
    );
    setDialogOpen(true);
  }

  function handleSave() {
    if (!name || !mykid || !classId) {
      toast.error(strings.errors.validation);
      return;
    }
    if (!/^\d{6}-\d{2}-\d{4}$/.test(mykid)) {
      toast.error(strings.students.mykidInvalid);
      return;
    }

    const payload = { name, mykid, sex, classId, subjectIds: selectedSubjects };

    if (editId) {
      updateStudent.mutate(
        { id: editId, ...payload } as Parameters<typeof updateStudent.mutate>[0],
        {
          onSuccess: () => {
            toast.success(strings.students.updateSuccess);
            setDialogOpen(false);
          },
          onError: (err) => toast.error(err.message),
        }
      );
    } else {
      createStudent.mutate(payload as Parameters<typeof createStudent.mutate>[0], {
        onSuccess: () => {
          toast.success(strings.students.addSuccess);
          setDialogOpen(false);
        },
        onError: (err) => toast.error(err.message),
      });
    }
  }

  function handleDelete(id: string) {
    if (!confirm(strings.students.deleteConfirm)) return;
    deleteStudent.mutate(id, {
      onSuccess: () => toast.success(strings.students.deleteSuccess),
      onError: (err) => toast.error(err.message),
    });
  }

  function handleExportExcel() {
    if (!filteredStudents?.length) return;
    exportToExcel({
      sheetName: strings.students.title,
      title: strings.students.title,
      columns: [
        { header: strings.students.name, key: "name", width: 30 },
        { header: strings.students.mykid, key: "mykid", width: 20 },
        { header: strings.students.sex, key: "sex", width: 10 },
        { header: strings.students.class, key: "className", width: 15 },
      ],
      data: filteredStudents.map((s) => ({
        name: s.name,
        mykid: s.mykid,
        sex: s.sex === "L" ? strings.common.male : strings.common.female,
        className: getClassName(s.classId),
      })),
      filename: "senarai-murid",
    });
  }

  function handleExportPDF() {
    if (!filteredStudents?.length) return;
    exportToPDF({
      title: strings.students.title,
      columns: [
        { header: strings.students.name, dataKey: "name" },
        { header: strings.students.mykid, dataKey: "mykid" },
        { header: strings.students.sex, dataKey: "sex" },
        { header: strings.students.class, dataKey: "className" },
      ],
      data: filteredStudents.map((s) => ({
        name: s.name,
        mykid: s.mykid,
        sex: s.sex === "L" ? strings.common.male : strings.common.female,
        className: getClassName(s.classId),
      })),
      filename: "senarai-murid",
    });
  }

  function toggleSubject(id: string) {
    setSelectedSubjects((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]
    );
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold">{strings.students.title}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={filterClassId} onValueChange={setFilterClassId}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder={strings.common.selectClass} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{strings.common.all}</SelectItem>
              {classes?.map((c) => (
                <SelectItem key={c._id} value={c._id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={handleExportExcel}>
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {strings.common.exportExcel}
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportPDF}>
            <FileDown className="mr-2 h-4 w-4" />
            {strings.common.exportPdf}
          </Button>
          {isAdmin && (
            <Button size="sm" onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              {strings.students.register}
            </Button>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={(filteredStudents as unknown as StudentRow[]) || []}
        searchKey="name"
        searchPlaceholder={strings.common.search}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editId ? strings.students.edit : strings.students.register}
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>{strings.students.name}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label>{strings.students.mykid}</Label>
              <Input
                value={mykid}
                onChange={(e) => setMykid(e.target.value)}
                placeholder="YYMMDD-SS-XXXX"
              />
              <p className="text-xs text-muted-foreground">{strings.students.mykidHelp}</p>
            </div>
            <div className="flex flex-col gap-2">
              <Label>{strings.students.sex}</Label>
              <Select value={sex} onValueChange={(v) => setSex(v as "L" | "P")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="L">{strings.common.male}</SelectItem>
                  <SelectItem value="P">{strings.common.female}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>{strings.students.class}</Label>
              <Select value={classId} onValueChange={setClassId}>
                <SelectTrigger>
                  <SelectValue placeholder={strings.common.selectClass} />
                </SelectTrigger>
                <SelectContent>
                  {classes?.map((c) => (
                    <SelectItem key={c._id} value={c._id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-2">
              <Label>{strings.students.subjects}</Label>
              <div className="grid max-h-40 grid-cols-2 gap-2 overflow-auto rounded-md border p-3">
                {subjects?.map((s) => (
                  <label key={s._id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={selectedSubjects.includes(s._id)}
                      onCheckedChange={() => toggleSubject(s._id)}
                    />
                    {s.name}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {strings.common.cancel}
            </Button>
            <Button onClick={handleSave} disabled={createStudent.isPending || updateStudent.isPending}>
              {strings.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
