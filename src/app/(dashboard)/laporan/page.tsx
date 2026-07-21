"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, FileSpreadsheet, FileDown } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useClasses } from "@/hooks/use-classes";
import { useReports } from "@/hooks/use-reports";
import { useAuth } from "@/hooks/use-auth";
import { strings } from "@/lib/i18n/strings";
import { formatMYT, formatMYTDateTime } from "@/lib/utils";
import { DataTable } from "@/components/tables/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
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

const reportTypes = [
  { value: "results", label: strings.reports.resultsReport },
  { value: "attendance", label: strings.reports.attendanceReport },
  { value: "feedback", label: strings.reports.feedbackReport },
];

const granularities = [
  { value: "daily", label: strings.common.daily },
  { value: "weekly", label: strings.common.weekly },
  { value: "monthly", label: strings.common.monthly },
  { value: "yearly", label: strings.common.yearly },
  { value: "custom", label: strings.common.customRange },
];

export default function ReportsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { data: classes } = useClasses();

  const [reportType, setReportType] = useState("results");
  const [scope, setScope] = useState(isAdmin ? "school" : "class");
  const [selectedClass, setSelectedClass] = useState("");
  const [granularity, setGranularity] = useState("monthly");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: reportData, isLoading, refetch, isFetching } = useReports({
    reportType,
    classId: scope === "class" ? selectedClass : undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  function handleGenerate() {
    if (scope === "class" && !selectedClass) {
      toast.error(strings.common.selectClass);
      return;
    }
    refetch();
  }

  const resultColumns: ColumnDef<Record<string, unknown>>[] = [
    {
      id: "student",
      header: strings.results.student,
      cell: ({ row }) => {
        const s = row.original.student as { name?: string } | undefined;
        return s?.name || "-";
      },
    },
    {
      id: "avgScore",
      header: strings.results.average,
      cell: ({ row }) => {
        const avg = row.original.avgScore;
        return typeof avg === "number" ? avg.toFixed(1) : "-";
      },
    },
    {
      id: "resultCount",
      header: strings.results.title,
      cell: ({ row }) => {
        const r = row.original.results as unknown[];
        return Array.isArray(r) ? r.length : 0;
      },
    },
  ];

  const attendanceColumns: ColumnDef<Record<string, unknown>>[] = [
    {
      id: "student",
      header: strings.results.student,
      cell: ({ row }) => {
        const s = row.original.student as { name?: string } | undefined;
        return s?.name || "-";
      },
    },
    {
      id: "hadir",
      header: strings.attendance.present,
      cell: ({ row }) => (
        <span className="text-emerald-600">{(row.original.hadir as number) || 0}</span>
      ),
    },
    {
      id: "tidak_hadir",
      header: strings.attendance.absent,
      cell: ({ row }) => (
        <span className="text-red-600">{(row.original.tidak_hadir as number) || 0}</span>
      ),
    },
    {
      id: "lewat",
      header: strings.attendance.late,
      cell: ({ row }) => (
        <span className="text-amber-600">{(row.original.lewat as number) || 0}</span>
      ),
    },
    {
      id: "total",
      header: strings.attendance.totalDays,
      cell: ({ row }) => (row.original.total as number) || 0,
    },
  ];

  const feedbackColumns: ColumnDef<Record<string, unknown>>[] = [
    {
      id: "student",
      header: strings.feedback.student,
      cell: ({ row }) => {
        const s = row.original.studentId as { name?: string } | undefined;
        return s?.name || "-";
      },
    },
    { accessorKey: "examName", header: strings.results.examPeriod },
    { accessorKey: "feedbackText", header: strings.feedback.text },
    {
      id: "enteredBy",
      header: strings.feedback.enteredBy,
      cell: ({ row }) => {
        const u = row.original.enteredBy as { name?: string } | undefined;
        return u?.name || "-";
      },
    },
    {
      accessorKey: "enteredAt",
      header: strings.feedback.enteredAt,
      cell: ({ row }) => {
        const v = row.original.enteredAt;
        return v ? formatMYT(v as string) : "-";
      },
    },
  ];

  function getColumns(): ColumnDef<Record<string, unknown>>[] {
    if (reportType === "results") return resultColumns;
    if (reportType === "attendance") return attendanceColumns;
    return feedbackColumns;
  }

  function handleExport(type: "excel" | "pdf") {
    if (!reportData?.data?.length) return;

    const title =
      reportTypes.find((r) => r.value === reportType)?.label || reportType;

    if (type === "excel") {
      let columns: { header: string; key: string; width?: number }[];
      let data: Record<string, unknown>[];

      if (reportType === "results") {
        columns = [
          { header: strings.results.student, key: "student", width: 25 },
          { header: strings.results.average, key: "avgScore", width: 12 },
          { header: strings.results.title, key: "count", width: 12 },
        ];
        data = reportData.data.map((r) => ({
          student: (r.student as { name?: string })?.name || "-",
          avgScore: typeof r.avgScore === "number" ? r.avgScore.toFixed(1) : "-",
          count: Array.isArray(r.results) ? r.results.length : 0,
        }));
      } else if (reportType === "attendance") {
        columns = [
          { header: strings.results.student, key: "student", width: 25 },
          { header: strings.attendance.present, key: "hadir", width: 12 },
          { header: strings.attendance.absent, key: "tidak_hadir", width: 12 },
          { header: strings.attendance.late, key: "lewat", width: 12 },
          { header: strings.attendance.totalDays, key: "total", width: 12 },
        ];
        data = reportData.data.map((r) => ({
          student: (r.student as { name?: string })?.name || "-",
          hadir: r.hadir || 0,
          tidak_hadir: r.tidak_hadir || 0,
          lewat: r.lewat || 0,
          total: r.total || 0,
        }));
      } else {
        columns = [
          { header: strings.feedback.student, key: "student", width: 25 },
          { header: strings.results.examPeriod, key: "examName", width: 25 },
          { header: strings.feedback.text, key: "feedbackText", width: 40 },
        ];
        data = reportData.data.map((r) => ({
          student: (r.studentId as { name?: string })?.name || "-",
          examName: r.examName || "-",
          feedbackText: r.feedbackText || "-",
        }));
      }

      exportToExcel({
        sheetName: title,
        title: `${strings.reports.schoolName} - ${title}`,
        subtitle: `${strings.reports.generatedAt}: ${formatMYTDateTime(new Date())}`,
        columns,
        data,
        filename: `laporan-${reportType}`,
      });
    } else {
      let columns: { header: string; dataKey: string }[];
      let data: Record<string, unknown>[];

      if (reportType === "results") {
        columns = [
          { header: strings.results.student, dataKey: "student" },
          { header: strings.results.average, dataKey: "avgScore" },
          { header: strings.results.title, dataKey: "count" },
        ];
        data = reportData.data.map((r) => ({
          student: (r.student as { name?: string })?.name || "-",
          avgScore: typeof r.avgScore === "number" ? r.avgScore.toFixed(1) : "-",
          count: Array.isArray(r.results) ? r.results.length : 0,
        }));
      } else if (reportType === "attendance") {
        columns = [
          { header: strings.results.student, dataKey: "student" },
          { header: strings.attendance.present, dataKey: "hadir" },
          { header: strings.attendance.absent, dataKey: "tidak_hadir" },
          { header: strings.attendance.late, dataKey: "lewat" },
          { header: strings.attendance.totalDays, dataKey: "total" },
        ];
        data = reportData.data.map((r) => ({
          student: (r.student as { name?: string })?.name || "-",
          hadir: r.hadir || 0,
          tidak_hadir: r.tidak_hadir || 0,
          lewat: r.lewat || 0,
          total: r.total || 0,
        }));
      } else {
        columns = [
          { header: strings.feedback.student, dataKey: "student" },
          { header: strings.results.examPeriod, dataKey: "examName" },
          { header: strings.feedback.text, dataKey: "feedbackText" },
        ];
        data = reportData.data.map((r) => ({
          student: (r.studentId as { name?: string })?.name || "-",
          examName: r.examName || "-",
          feedbackText: r.feedbackText || "-",
        }));
      }

      exportToPDF({
        title: `${strings.reports.schoolName} - ${title}`,
        subtitle: `${strings.reports.generatedAt}: ${formatMYTDateTime(new Date())}`,
        columns,
        data,
        filename: `laporan-${reportType}`,
        orientation: "landscape",
      });
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6"
    >
      <h2 className="text-xl font-bold">{strings.reports.title}</h2>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{strings.reports.generate}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col gap-1">
              <Label className="text-xs">{strings.reports.reportTitle}</Label>
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {reportTypes.map((rt) => (
                    <SelectItem key={rt.value} value={rt.value}>
                      {rt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {isAdmin && (
              <div className="flex flex-col gap-1">
                <Label className="text-xs">{strings.reports.scope}</Label>
                <Select value={scope} onValueChange={setScope}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="class">{strings.reports.singleClass}</SelectItem>
                    <SelectItem value="school">{strings.reports.wholeSchool}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {scope === "class" && (
              <div className="flex flex-col gap-1">
                <Label className="text-xs">{strings.common.selectClass}</Label>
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
              </div>
            )}

            <div className="flex flex-col gap-1">
              <Label className="text-xs">{strings.reports.granularity}</Label>
              <Select value={granularity} onValueChange={setGranularity}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {granularities.map((g) => (
                    <SelectItem key={g.value} value={g.value}>
                      {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {granularity === "custom" && (
              <>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs">{strings.reports.startDate}</Label>
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs">{strings.reports.endDate}</Label>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button onClick={handleGenerate} disabled={isFetching}>
              <BarChart3 className="mr-2 h-4 w-4" />
              {strings.reports.generate}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoading || isFetching ? (
        <Skeleton className="h-64 w-full" />
      ) : reportData?.data?.length ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1 rounded-md bg-muted/50 p-4">
            <p className="text-sm font-medium">{strings.reports.schoolName}</p>
            <p className="text-xs text-muted-foreground">
              {reportTypes.find((r) => r.value === reportType)?.label} |{" "}
              {strings.reports.generatedAt}: {formatMYTDateTime(new Date())}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExport("excel")}>
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              {strings.common.exportExcel}
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleExport("pdf")}>
              <FileDown className="mr-2 h-4 w-4" />
              {strings.common.exportPdf}
            </Button>
          </div>
          <DataTable columns={getColumns()} data={reportData.data} />
        </div>
      ) : reportData ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            {strings.reports.noData}
          </CardContent>
        </Card>
      ) : null}
    </motion.div>
  );
}
