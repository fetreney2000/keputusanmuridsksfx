"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  RefreshCw,
  FileSpreadsheet,
  FileDown,
  Users,
  UserCheck,
  UserX,
  TrendingUp,
} from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useStudents } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import {
  useAttendance,
  useTodayAttendance,
  useAttendanceStats,
  useSyncAttendance,
} from "@/hooks/use-attendance";
import { strings } from "@/lib/i18n/strings";
import { formatMYT } from "@/lib/utils";
import { DataTable } from "@/components/tables/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "sonner";

interface AttendanceSummary {
  studentId: string;
  studentName: string;
  present: number;
  absent: number;
  total: number;
  rate: number;
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AttendancePage() {
  const { data: classes } = useClasses();
  const [selectedClass, setSelectedClass] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statsType, setStatsType] = useState("monthly");

  const { data: students, isLoading: loadingStudents } = useStudents(
    selectedClass || undefined
  );

  const { data: todayData } = useTodayAttendance(
    selectedClass || undefined
  );

  const { data: statsData } = useAttendanceStats({
    type: statsType,
    classId: selectedClass || undefined,
    from: startDate || undefined,
    to: endDate || undefined,
  });

  const {
    data: attendance,
    isLoading: loadingAttendance,
  } = useAttendance({
    classId: selectedClass || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const syncMutation = useSyncAttendance();

  const summary: AttendanceSummary[] = useMemo(() => {
    if (!students || !attendance) return [];

    const studentMap = new Map<string, string>();
    for (const s of students) {
      const sid = (s as Record<string, unknown>)._id as string;
      studentMap.set(sid, s.name);
    }

    const countMap = new Map<string, { present: number; total: number }>();
    for (const sid of studentMap.keys()) {
      countMap.set(sid, { present: 0, total: 0 });
    }

    for (const r of attendance) {
      const sid =
        typeof r.studentId === "object" && r.studentId !== null
          ? r.studentId._id
          : (r.studentId as string);
      const entry = countMap.get(sid);
      if (!entry) continue;
      entry.total++;
      if (r.status === "hadir") entry.present++;
    }

    return Array.from(studentMap.entries()).map(([sid, name]) => {
      const c = countMap.get(sid) || { present: 0, total: 0 };
      return {
        studentId: sid,
        studentName: name,
        present: c.present,
        absent: c.total - c.present,
        total: c.total,
        rate: c.total > 0 ? Math.round((c.present / c.total) * 100) : 0,
      };
    });
  }, [students, attendance]);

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
      accessorKey: "total",
      header: strings.attendance.totalDays,
    },
    {
      accessorKey: "rate",
      header: strings.attendance.attendanceRate,
      cell: ({ row }) => {
        const rate = row.original.rate;
        const color =
          rate >= 90
            ? "text-emerald-600 bg-emerald-50 dark:bg-emerald-950"
            : rate >= 75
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

  function handleSync() {
    syncMutation.mutate(
      {
        classId: selectedClass || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      },
      {
        onSuccess: (data) => {
          toast.success(`Berjaya menyegerakkan ${data.synced} rekod kehadiran`);
        },
        onError: (err) => toast.error(err.message),
      }
    );
  }

  function handleExport(type: "excel" | "pdf") {
    if (!summary.length) return;
    const data = summary.map((s) => ({
      name: s.studentName,
      present: s.present,
      absent: s.absent,
      total: s.total,
      rate: `${s.rate}%`,
    }));
    if (type === "excel") {
      exportToExcel({
        sheetName: strings.attendance.title,
        title: strings.attendance.title,
        subtitle: startDate && endDate ? `${formatMYT(startDate)} - ${formatMYT(endDate)}` : undefined,
        columns: [
          { header: strings.students.name, key: "name", width: 25 },
          { header: strings.attendance.present, key: "present", width: 12 },
          { header: strings.attendance.absent, key: "absent", width: 12 },
          { header: strings.attendance.totalDays, key: "total", width: 12 },
          { header: strings.attendance.attendanceRate, key: "rate", width: 15 },
        ],
        data,
        filename: "kehadiran-murid",
      });
    } else {
      exportToPDF({
        title: strings.attendance.title,
        subtitle: startDate && endDate ? `${formatMYT(startDate)} - ${formatMYT(endDate)}` : undefined,
        columns: [
          { header: strings.students.name, dataKey: "name" },
          { header: strings.attendance.present, dataKey: "present" },
          { header: strings.attendance.absent, dataKey: "absent" },
          { header: strings.attendance.totalDays, dataKey: "total" },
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
            onClick={handleSync}
            disabled={syncMutation.isPending}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${syncMutation.isPending ? "animate-spin" : ""}`}
            />
            {strings.attendance.refreshData}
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
        <CardContent className="pt-6">
          <div className="grid gap-3 sm:grid-cols-4">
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
            <div className="flex flex-col gap-1">
              <Label className="text-xs">{strings.attendance.summary}</Label>
              <Select value={statsType} onValueChange={setStatsType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">{strings.common.daily}</SelectItem>
                  <SelectItem value="weekly">{strings.common.weekly}</SelectItem>
                  <SelectItem value="monthly">{strings.common.monthly}</SelectItem>
                  <SelectItem value="yearly">{strings.common.yearly}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedClass && todayData && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Users}
            label={strings.attendance.totalDays}
            value={todayData.totalStudents}
            color="bg-primary"
          />
          <StatCard
            icon={UserCheck}
            label={strings.attendance.present}
            value={todayData.totalHadir}
            color="bg-emerald-600"
          />
          <StatCard
            icon={UserX}
            label={strings.attendance.absent}
            value={todayData.totalTidakHadir}
            color="bg-red-600"
          />
          <StatCard
            icon={TrendingUp}
            label={strings.attendance.attendanceRate}
            value={`${todayData.attendancePercentage}%`}
            color="bg-amber-600"
          />
        </div>
      )}

      {selectedClass && todayData?.absentList && todayData.absentList.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {strings.attendance.absent} — {todayData.date}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {todayData.absentList.map((s) => (
                <Badge key={s.id} variant="destructive">
                  {s.name}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedClass && statsData?.days && statsData.days.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {strings.attendance.trendView} — {statsData.range.from} → {statsData.range.to}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-1">
              {statsData.days.map((d) => {
                const color =
                  d.percentage >= 90
                    ? "bg-emerald-500"
                    : d.percentage >= 75
                      ? "bg-amber-500"
                      : "bg-red-500";
                return (
                  <div
                    key={d.date}
                    className={`h-8 w-8 rounded ${color} flex items-center justify-center`}
                    title={`${d.date}: ${d.hadir}/${d.hadir + d.tidakHadir} (${d.percentage}%)`}
                  >
                    <span className="text-[10px] font-bold text-white">
                      {new Date(d.date).getDate()}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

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
