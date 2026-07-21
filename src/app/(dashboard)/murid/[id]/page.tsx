"use client";

import { use } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, FileSpreadsheet, FileDown } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useStudent } from "@/hooks/use-students";
import { useResults } from "@/hooks/use-results";
import { useFeedbacks } from "@/hooks/use-feedback";
import { useAttendance } from "@/hooks/use-attendance";
import { strings } from "@/lib/i18n/strings";
import { formatMYT, getGradeColor } from "@/lib/utils";
import { DataTable } from "@/components/tables/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { exportToExcel } from "@/lib/exports/excel";
import { exportToPDF } from "@/lib/exports/pdf";

interface ResultRow {
  _id: string;
  examName: string;
  subjectId: { name: string; code: string } | string;
  score: number;
  grade: string;
  enteredAt: string;
}

interface FeedbackRow {
  _id: string;
  examName: string;
  feedbackText: string;
  enteredBy: { name: string } | string;
  enteredAt: string;
}

function getSubjectName(s: ResultRow["subjectId"]): string {
  return typeof s === "object" && s !== null ? (s as { name: string }).name : "-";
}

function getFeedbackAuthor(f: FeedbackRow["enteredBy"]): string {
  return typeof f === "object" && f !== null ? (f as { name: string }).name : "-";
}

export default function StudentProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: student, isLoading: loadingStudent } = useStudent(id);
  const { data: results, isLoading: loadingResults } = useResults();
  const { data: feedbacks, isLoading: loadingFeedbacks } = useFeedbacks({ studentId: id });
  const { data: attendance, isLoading: loadingAttendance } = useAttendance({ studentId: id });

  const studentResults = results?.filter((r) => {
    const sid = typeof r.studentId === "object" ? r.studentId._id : r.studentId;
    return sid === id;
  });

  const resultColumns: ColumnDef<ResultRow>[] = [
    { accessorKey: "examName", header: strings.results.examPeriod },
    { id: "subject", header: strings.results.subject, cell: ({ row }) => getSubjectName(row.original.subjectId) },
    { accessorKey: "score", header: strings.results.score },
    {
      accessorKey: "grade",
      header: strings.results.grade,
      cell: ({ row }) => (
        <span className={`font-bold ${getGradeColor(row.original.grade)}`}>
          {row.original.grade}
        </span>
      ),
    },
    {
      accessorKey: "enteredAt",
      header: strings.results.enteredAt,
      cell: ({ row }) => formatMYT(row.original.enteredAt),
    },
  ];

  const presentCount = attendance?.filter((a) => a.status === "hadir").length ?? 0;
  const absentCount = attendance?.filter((a) => a.status === "tidak_hadir").length ?? 0;
  const totalDays = attendance?.length ?? 0;
  const attendanceRate = totalDays > 0 ? Math.round((presentCount / totalDays) * 100) : 0;

  const handleExportResults = (type: "excel" | "pdf") => {
    if (!studentResults?.length) return;
    const data = studentResults.map((r) => ({
      examName: r.examName,
      subject: getSubjectName(r.subjectId),
      score: r.score,
      grade: r.grade,
      date: formatMYT(r.enteredAt),
    }));
    if (type === "excel") {
      exportToExcel({
        sheetName: strings.students.results,
        title: `${strings.students.results} - ${student?.name || ""}`,
        columns: [
          { header: strings.results.examPeriod, key: "examName" },
          { header: strings.results.subject, key: "subject" },
          { header: strings.results.score, key: "score" },
          { header: strings.results.grade, key: "grade" },
          { header: strings.results.enteredAt, key: "date" },
        ],
        data,
        filename: `keputusan-${student?.name || id}`,
      });
    } else {
      exportToPDF({
        title: `${strings.students.results} - ${student?.name || ""}`,
        columns: [
          { header: strings.results.examPeriod, dataKey: "examName" },
          { header: strings.results.subject, dataKey: "subject" },
          { header: strings.results.score, dataKey: "score" },
          { header: strings.results.grade, dataKey: "grade" },
          { header: strings.results.enteredAt, dataKey: "date" },
        ],
        data,
        filename: `keputusan-${student?.name || id}`,
      });
    }
  };

  const handleExportFeedback = (type: "excel" | "pdf") => {
    if (!feedbacks?.length) return;
    const data = feedbacks.map((f) => ({
      examName: f.examName,
      feedback: f.feedbackText,
      by: getFeedbackAuthor(f.enteredBy),
      date: formatMYT(f.enteredAt),
    }));
    if (type === "excel") {
      exportToExcel({
        sheetName: strings.students.feedback,
        title: `${strings.students.feedback} - ${student?.name || ""}`,
        columns: [
          { header: strings.feedback.student, key: "examName" },
          { header: strings.feedback.text, key: "feedback" },
          { header: strings.feedback.enteredBy, key: "by" },
          { header: strings.feedback.enteredAt, key: "date" },
        ],
        data,
        filename: `maklum-balas-${student?.name || id}`,
      });
    } else {
      exportToPDF({
        title: `${strings.students.feedback} - ${student?.name || ""}`,
        columns: [
          { header: strings.feedback.student, dataKey: "examName" },
          { header: strings.feedback.text, dataKey: "feedback" },
          { header: strings.feedback.enteredBy, dataKey: "by" },
          { header: strings.feedback.enteredAt, dataKey: "date" },
        ],
        data,
        filename: `maklum-balas-${student?.name || id}`,
      });
    }
  };

  if (loadingStudent) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <p className="text-muted-foreground">{strings.errors.notFound}</p>
        <Link href="/murid">
          <Button variant="outline">{strings.common.back}</Button>
        </Link>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6"
    >
      <div className="flex items-center gap-3">
        <Link href="/murid">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h2 className="text-xl font-bold">{strings.students.profile}</h2>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-2xl font-bold text-primary-foreground">
              {student.name?.charAt(0)?.toUpperCase()}
            </div>
            <div>
              <h3 className="text-lg font-bold">{student.name}</h3>
              <p className="text-sm text-muted-foreground">{(student as Record<string, unknown>).mykid as string}</p>
              <div className="mt-1 flex items-center gap-2">
                <Badge variant="outline">
                  {(student as Record<string, unknown>).sex === "L" ? strings.common.male : strings.common.female}
                </Badge>
                <Badge variant="secondary">
                  {typeof student.classId === "object"
                    ? (student.classId as { name: string }).name
                    : "-"}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="results" className="w-full">
        <TabsList>
          <TabsTrigger value="results">{strings.students.results}</TabsTrigger>
          <TabsTrigger value="feedback">{strings.students.feedback}</TabsTrigger>
          <TabsTrigger value="attendance">{strings.students.attendance}</TabsTrigger>
        </TabsList>

        <TabsContent value="results" className="mt-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => handleExportResults("excel")}>
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                {strings.common.exportExcel}
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExportResults("pdf")}>
                <FileDown className="mr-2 h-4 w-4" />
                {strings.common.exportPdf}
              </Button>
            </div>
            {loadingResults ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <DataTable
                columns={resultColumns}
                data={(studentResults as ResultRow[]) || []}
                searchKey="examName"
                searchPlaceholder={strings.common.search}
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="feedback" className="mt-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => handleExportFeedback("excel")}>
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                {strings.common.exportExcel}
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExportFeedback("pdf")}>
                <FileDown className="mr-2 h-4 w-4" />
                {strings.common.exportPdf}
              </Button>
            </div>
            {loadingFeedbacks ? (
              <Skeleton className="h-40 w-full" />
            ) : feedbacks?.length ? (
              <div className="flex flex-col gap-3">
                {feedbacks.map((fb) => (
                  <Card key={fb._id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge variant="outline" className="mb-2">
                            {fb.examName}
                          </Badge>
                          <p className="text-sm">{fb.feedbackText}</p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {formatMYT(fb.enteredAt)}
                        </p>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {strings.feedback.enteredBy}: {getFeedbackAuthor(fb.enteredBy)}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-center text-sm text-muted-foreground">
                {strings.feedback.noFeedback}
              </p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="attendance" className="mt-4">
          {loadingAttendance ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">
                    {strings.attendance.totalDays}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{totalDays}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">
                    {strings.attendance.presentDays}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-emerald-600">{presentCount}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">
                    {strings.attendance.absentDays}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold text-red-600">{absentCount}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-muted-foreground">
                    {strings.attendance.attendanceRate}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p
                    className={`text-3xl font-bold ${
                      attendanceRate > 90
                        ? "text-emerald-600"
                        : attendanceRate > 75
                          ? "text-amber-600"
                          : "text-red-600"
                    }`}
                  >
                    {attendanceRate}%
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
