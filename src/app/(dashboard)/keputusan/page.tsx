"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Save, FileSpreadsheet, FileDown } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useStudents } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useSubjects } from "@/hooks/use-subjects";
import { useResults, useCreateResults } from "@/hooks/use-results";
import { strings } from "@/lib/i18n/strings";
import { formatMYT, getExamGrade, getGradeColor } from "@/lib/utils";
import { DataTable } from "@/components/tables/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

const examPeriods = [
  { value: "Peperiksaan Pertengahan Tahun", label: strings.results.examPeriods.midYear },
  { value: "Peperiksaan Akhir Tahun", label: strings.results.examPeriods.finalYear },
  { value: "Peperiksaan Percubaan", label: strings.results.examPeriods.trial },
  { value: "Ujian Bulanan", label: strings.results.examPeriods.monthly },
];

interface ScoreEntry {
  studentId: string;
  studentName: string;
  score: string;
}

interface ResultRow {
  _id: string;
  studentId: { _id: string; name: string; mykid: string } | string;
  subjectId: { _id: string; name: string; code: string } | string;
  classId: { _id: string; name: string } | string;
  examName: string;
  score: number;
  grade: string;
  enteredBy: { name: string } | string;
  enteredAt: string;
}

function getStudentName(s: ResultRow["studentId"]): string {
  return typeof s === "object" && s !== null ? (s as { name: string }).name : "-";
}

function getSubjectName(s: ResultRow["subjectId"]): string {
  return typeof s === "object" && s !== null ? (s as { name: string }).name : "-";
}

function getClassName(c: ResultRow["classId"]): string {
  return typeof c === "object" && c !== null ? (c as { name: string }).name : "-";
}

export default function ResultsPage() {
  const { data: classes } = useClasses();
  const { data: subjects } = useSubjects();
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedExam, setSelectedExam] = useState("");
  const [scores, setScores] = useState<Record<string, string>>({});

  const { data: students, isLoading: loadingStudents } = useStudents(
    selectedClass || undefined
  );
  const { data: existingResults, isLoading: loadingResults } = useResults({
    classId: selectedClass && selectedClass !== "all" ? selectedClass : undefined,
    subjectId: selectedSubject || undefined,
    examName: selectedExam || undefined,
  });
  const createResults = useCreateResults();

  const canEnter = selectedClass && selectedSubject && selectedExam;

  const scoreEntries: ScoreEntry[] = useMemo(() => {
    if (!students) return [];
    return students.map((s) => {
      const sid = (s as Record<string, unknown>)._id as string;
      return {
        studentId: sid,
        studentName: s.name,
        score: scores[sid] ?? "",
      };
    });
  }, [students, scores]);

  function handleScoreChange(studentId: string, value: string) {
    setScores((prev) => ({ ...prev, [studentId]: value }));
  }

  function handleSaveAll() {
    if (!canEnter) return;
    const entries = Object.entries(scores)
      .filter(([, v]) => v !== "")
      .map(([studentId, scoreStr]) => {
        const score = Number(scoreStr);
        return {
          studentId,
          subjectId: selectedSubject,
          examName: selectedExam,
          score,
          grade: getExamGrade(score),
          classId: selectedClass,
        };
      });

    if (!entries.length) {
      toast.error(strings.results.scoreRequired);
      return;
    }

    const invalid = entries.find((e) => e.score < 0 || e.score > 100);
    if (invalid) {
      toast.error(strings.results.scoreRange);
      return;
    }

    createResults.mutate(entries, {
      onSuccess: () => {
        toast.success(strings.results.batchSuccess);
        setScores({});
      },
      onError: (err) => toast.error(err.message),
    });
  }

  const viewColumns: ColumnDef<ResultRow>[] = [
    { id: "student", header: strings.results.student, cell: ({ row }) => getStudentName(row.original.studentId) },
    { id: "subject", header: strings.results.subject, cell: ({ row }) => getSubjectName(row.original.subjectId) },
    { accessorKey: "examName", header: strings.results.examPeriod },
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

  function handleExport(type: "excel" | "pdf") {
    if (!existingResults?.length) return;
    const data = existingResults.map((r) => ({
      student: getStudentName(r.studentId),
      subject: getSubjectName(r.subjectId),
      className: getClassName(r.classId),
      examName: r.examName,
      score: r.score,
      grade: r.grade,
      date: formatMYT(r.enteredAt),
    }));
    if (type === "excel") {
      exportToExcel({
        sheetName: strings.results.title,
        title: strings.results.title,
        columns: [
          { header: strings.results.student, key: "student", width: 25 },
          { header: strings.results.subject, key: "subject", width: 20 },
          { header: strings.students.class, key: "className", width: 15 },
          { header: strings.results.examPeriod, key: "examName", width: 25 },
          { header: strings.results.score, key: "score", width: 10 },
          { header: strings.results.grade, key: "grade", width: 10 },
        ],
        data,
        filename: "keputusan-peperiksaan",
      });
    } else {
      exportToPDF({
        title: strings.results.title,
        columns: [
          { header: strings.results.student, dataKey: "student" },
          { header: strings.results.subject, dataKey: "subject" },
          { header: strings.results.examPeriod, dataKey: "examName" },
          { header: strings.results.score, dataKey: "score" },
          { header: strings.results.grade, dataKey: "grade" },
        ],
        data,
        filename: "keputusan-peperiksaan",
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
      <h2 className="text-xl font-bold">{strings.results.title}</h2>

      <Tabs defaultValue="enter" className="w-full">
        <TabsList>
          <TabsTrigger value="enter">{strings.results.enter}</TabsTrigger>
          <TabsTrigger value="view">{strings.common.view}</TabsTrigger>
        </TabsList>

        <TabsContent value="enter" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{strings.results.enter}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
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

                <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                  <SelectTrigger>
                    <SelectValue placeholder={strings.common.selectSubject} />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects?.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={selectedExam} onValueChange={setSelectedExam}>
                  <SelectTrigger>
                    <SelectValue placeholder={strings.results.selectExamPeriod} />
                  </SelectTrigger>
                  <SelectContent>
                    {examPeriods.map((ep) => (
                      <SelectItem key={ep.value} value={ep.value}>
                        {ep.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {canEnter && (
                <>
                  {loadingStudents ? (
                    <Skeleton className="h-64 w-full" />
                  ) : (
                    <div className="rounded-md border">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b bg-muted/50">
                            <th className="px-4 py-3 text-left text-sm font-medium">
                              {strings.students.name}
                            </th>
                            <th className="w-32 px-4 py-3 text-left text-sm font-medium">
                              {strings.results.score}
                            </th>
                            <th className="w-20 px-4 py-3 text-left text-sm font-medium">
                              {strings.results.grade}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {scoreEntries.map((entry) => {
                            const numScore = Number(entry.score);
                            const grade = entry.score !== "" ? getExamGrade(numScore) : "-";
                            return (
                              <tr key={entry.studentId} className="border-b">
                                <td className="px-4 py-2 text-sm">{entry.studentName}</td>
                                <td className="px-4 py-2">
                                  <Input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={entry.score}
                                    onChange={(e) =>
                                      handleScoreChange(entry.studentId, e.target.value)
                                    }
                                    className="h-8 w-24"
                                  />
                                </td>
                                <td className="px-4 py-2">
                                  <span
                                    className={`text-sm font-bold ${
                                      grade !== "-" ? getGradeColor(grade) : "text-muted-foreground"
                                    }`}
                                  >
                                    {grade}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <div className="flex justify-end">
                    <Button onClick={handleSaveAll} disabled={createResults.isPending}>
                      <Save className="mr-2 h-4 w-4" />
                      {strings.common.save}
                    </Button>
                  </div>
                </>
              )}

              {!canEnter && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {strings.results.selectSubjectFirst}
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="view" className="mt-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Select value={selectedClass} onValueChange={setSelectedClass}>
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
              <Button variant="outline" size="sm" onClick={() => handleExport("excel")}>
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                {strings.common.exportExcel}
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleExport("pdf")}>
                <FileDown className="mr-2 h-4 w-4" />
                {strings.common.exportPdf}
              </Button>
            </div>
            {loadingResults ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <DataTable
                columns={viewColumns}
                data={(existingResults as ResultRow[]) || []}
                searchKey="examName"
                searchPlaceholder={strings.common.search}
              />
            )}
          </div>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
