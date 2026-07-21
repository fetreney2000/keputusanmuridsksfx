"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Save } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useStudents } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useFeedbacks, useCreateFeedback } from "@/hooks/use-feedback";
import { strings } from "@/lib/i18n/strings";
import { formatMYT } from "@/lib/utils";
import { DataTable } from "@/components/tables/data-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const examPeriods = [
  { value: "Peperiksaan Pertengahan Tahun", label: strings.results.examPeriods.midYear },
  { value: "Peperiksaan Akhir Tahun", label: strings.results.examPeriods.finalYear },
  { value: "Peperiksaan Percubaan", label: strings.results.examPeriods.trial },
  { value: "Ujian Bulanan", label: strings.results.examPeriods.monthly },
];

interface FeedbackRow {
  _id: string;
  studentId: { _id: string; name: string; mykid: string } | string;
  classId: { _id: string; name: string } | string;
  feedbackText: string;
  examName: string;
  enteredBy: { name: string } | string;
  enteredAt: string;
}

function getStudentName(s: FeedbackRow["studentId"]): string {
  return typeof s === "object" && s !== null ? (s as { name: string }).name : "-";
}

function getAuthor(f: FeedbackRow["enteredBy"]): string {
  return typeof f === "object" && f !== null ? (f as { name: string }).name : "-";
}

export default function FeedbackPage() {
  const { data: classes } = useClasses();
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedExam, setSelectedExam] = useState("");
  const [feedbackTexts, setFeedbackTexts] = useState<Record<string, string>>({});

  const { data: students, isLoading: loadingStudents } = useStudents(
    selectedClass || undefined
  );
  const { data: existingFeedbacks, isLoading: loadingFeedbacks } = useFeedbacks({
    classId: selectedClass || undefined,
    examName: selectedExam || undefined,
  });
  const createFeedback = useCreateFeedback();

  const canEnter = selectedClass && selectedExam;

  function handleTextChange(studentId: string, value: string) {
    setFeedbackTexts((prev) => ({ ...prev, [studentId]: value }));
  }

  function handleSave(studentId: string) {
    const text = feedbackTexts[studentId];
    if (!text?.trim()) {
      toast.error(strings.errors.required);
      return;
    }
    createFeedback.mutate(
      {
        studentId,
        classId: selectedClass,
        feedbackText: text,
        examName: selectedExam,
      },
      {
        onSuccess: () => {
          toast.success(strings.feedback.addSuccess);
          setFeedbackTexts((prev) => {
            const next = { ...prev };
            delete next[studentId];
            return next;
          });
        },
        onError: (err) => toast.error(err.message),
      }
    );
  }

  const viewColumns: ColumnDef<FeedbackRow>[] = [
    { id: "student", header: strings.feedback.student, cell: ({ row }) => getStudentName(row.original.studentId) },
    { accessorKey: "examName", header: strings.results.examPeriod },
    { accessorKey: "feedbackText", header: strings.feedback.text },
    { id: "enteredBy", header: strings.feedback.enteredBy, cell: ({ row }) => getAuthor(row.original.enteredBy) },
    {
      accessorKey: "enteredAt",
      header: strings.feedback.enteredAt,
      cell: ({ row }) => formatMYT(row.original.enteredAt),
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6"
    >
      <h2 className="text-xl font-bold">{strings.feedback.title}</h2>

      <Tabs defaultValue="enter" className="w-full">
        <TabsList>
          <TabsTrigger value="enter">{strings.feedback.enter}</TabsTrigger>
          <TabsTrigger value="view">{strings.common.view}</TabsTrigger>
        </TabsList>

        <TabsContent value="enter" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{strings.feedback.enter}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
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
                  ) : students?.length ? (
                    <div className="flex flex-col gap-4">
                      {students.map((student) => {
                        const sid = (student as Record<string, unknown>)._id as string;
                        return (
                        <Card key={sid}>
                          <CardContent className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-start">
                            <div className="flex-1">
                              <p className="font-medium">{student.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {(student as Record<string, unknown>).mykid as string}
                              </p>
                            </div>
                            <div className="flex flex-1 flex-col gap-2">
                              <Textarea
                                value={feedbackTexts[sid] ?? ""}
                                onChange={(e) =>
                                  handleTextChange(sid, e.target.value)
                                }
                                placeholder={strings.feedback.textPlaceholder}
                                rows={2}
                              />
                            </div>
                            <Button
                              size="sm"
                              onClick={() => handleSave(sid)}
                              disabled={createFeedback.isPending}
                            >
                              <Save className="mr-1 h-3 w-3" />
                              {strings.common.save}
                            </Button>
                          </CardContent>
                        </Card>
                      );
                      })}
                    </div>
                  ) : (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      {strings.students.noStudents}
                    </p>
                  )}
                </>
              )}

              {!canEnter && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {strings.common.selectClass}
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
            </div>
            {loadingFeedbacks ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <DataTable
                columns={viewColumns}
                data={(existingFeedbacks as FeedbackRow[]) || []}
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
