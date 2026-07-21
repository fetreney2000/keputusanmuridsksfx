"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { RefreshCw, FileSpreadsheet, FileDown } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useStudents } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useAttendance } from "@/hooks/use-attendance";
import { strings } from "@/lib/i18n/strings";
import { DataTable } from "@/components/tables/data-table";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { exportToExcel } from "@/lib/exports/excel";
import { exportToPDF } from "@/lib/exports/pdf";

interface AttendanceSummary {
  studentId: string;
  studentName: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
  rate: number;
}

export default function AttendancePage() {
  const { data: classes } = useClasses();
  const [selectedClass, setSelectedClass] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: students, isLoading: loadingStudents } = useStudents(
    selectedClass || undefined
  );

  const studentIds = useMemo(
    () => students?.map((s) => (s as Record<string, unknown>)._id as string) || [],
    [students]
  );

  const {
    data: attendance,
    isLoading: loadingAttendance,
    refetch,
    isFetching,
  } = useAttendance({
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const summary: AttendanceSummary[] = useMemo(() => {
    if (!students || !attendance) return [];

    const idSet = new Set(studentIds);
    const filtered = attendance.filter((a) => {
      const sid = typeof a.studentId === "object" ? a.studentId._id : a.studentId;
      return idSet.has(sid);
    });

    const map = new Map<string, AttendanceSummary>();
    for (const s of students) {
      const sid = (s as Record<string, unknown>)._id as string;
      map.set(sid, {
        studentId: sid,
        studentName: s.name,
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
        total: 0,
        rate: 0,
      });
    }

    for (const r of filtered) {
      const sid = typeof r.studentId === "object" ? r.studentId._id : r.studentId;
      const entry = map.get(sid);
      if (!entry) continue;
      if (r.status === "hadir") entry.present++;
      else if (r.status === "tidak_hadir") entry.absent++;
      else if (r.status === "lewat") entry.late++;
      else if (r.status === "dikecualikan") entry.excused++;
      entry.total++;
    }

    for (const entry of map.values()) {
      entry.rate =
        entry.total > 0 ? Math.round((entry.present / entry.total) * 100) : 0;
    }

    return Array.from(map.values());
  }, [students, attendance, studentIds]);

  const columns: ColumnDef<AttendanceSummary>[] = [
    { accessorKey: "studentName", header: strings.students.name },
    {
      accessorKey: "present",
      header: strings.attendance.present,
      cell: ({ row }) => (
        <span className="font-medium text-emerald-600">{row.original.present}</span>
      ),
    },
    {
      accessorKey: "absent",
      header: strings.attendance.absent,
      cell: ({ row }) => (
        <span className="font-medium text-red-600">{row.original.absent}</span>
      ),
    },
    {
      accessorKey: "late",
      header: strings.attendance.late,
      cell: ({ row }) => (
        <span className="font-medium text-amber-600">{row.original.late}</span>
      ),
    },
    {
      accessorKey: "rate",
      header: strings.attendance.attendanceRate,
      cell: ({ row }) => {
        const rate = row.original.rate;
        const color =
          rate > 90
            ? "text-emerald-600 bg-emerald-50 dark:bg-emerald-950"
            : rate > 75
              ? "text-amber-600 bg-amber-50 dark:bg-amber-950"
              : "text-red-600 bg-red-50 dark:bg-red-950";
        return (
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${color}`}>
            {rate}%
          </span>
        );
      },
    },
  ];

  function handleExport(type: "excel" | "pdf") {
    if (!summary.length) return;
    const data = summary.map((s) => ({
      name: s.studentName,
      present: s.present,
      absent: s.absent,
      late: s.late,
      rate: `${s.rate}%`,
    }));
    if (type === "excel") {
      exportToExcel({
        sheetName: strings.attendance.title,
        title: strings.attendance.title,
        columns: [
          { header: strings.students.name, key: "name", width: 25 },
          { header: strings.attendance.present, key: "present", width: 12 },
          { header: strings.attendance.absent, key: "absent", width: 12 },
          { header: strings.attendance.late, key: "late", width: 12 },
          { header: strings.attendance.attendanceRate, key: "rate", width: 15 },
        ],
        data,
        filename: "kehadiran-murid",
      });
    } else {
      exportToPDF({
        title: strings.attendance.title,
        columns: [
          { header: strings.students.name, dataKey: "name" },
          { header: strings.attendance.present, dataKey: "present" },
          { header: strings.attendance.absent, dataKey: "absent" },
          { header: strings.attendance.late, dataKey: "late" },
          { header: strings.attendance.attendanceRate, dataKey: "rate" },
        ],
        data,
        filename: "kehadiran-murid",
      });
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold">{strings.attendance.title}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            {strings.common.refresh}
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("excel")}>
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {strings.common.exportExcel}
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport("pdf")}>
            <FileDown className="mr-2 h-4 w-4" />
            {strings.common.exportPdf}
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 pt-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <Select value={selectedClass} onValueChange={setSelectedClass}>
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
            <div className="flex flex-col gap-1">
              <Label className="text-xs">{strings.common.from}</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs">{strings.common.to}</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {loadingStudents || loadingAttendance ? (
        <Skeleton className="h-64 w-full" />
      ) : selectedClass ? (
        <DataTable
          columns={columns}
          data={summary}
          searchKey="studentName"
          searchPlaceholder={strings.common.search}
        />
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {strings.common.selectClass}
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}
