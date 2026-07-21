"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Users,
  School,
  BookOpen,
  FileText,
  MessageSquare,
  CalendarCheck,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useStudents } from "@/hooks/use-students";
import { useClasses } from "@/hooks/use-classes";
import { useSubjects } from "@/hooks/use-subjects";
import { strings } from "@/lib/i18n/strings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: studentsData, isLoading: loadingStudents } = useStudents();
  const { data: classesData, isLoading: loadingClasses } = useClasses();
  const { data: subjectsData, isLoading: loadingSubjects } = useSubjects();

  const studentCount = studentsData?.length ?? 0;
  const classCount = classesData?.length ?? 0;
  const subjectCount = subjectsData?.length ?? 0;

  const stats = [
    {
      title: strings.dashboard.totalStudents,
      value: studentCount,
      icon: Users,
      loading: loadingStudents,
      color: "text-blue-600",
      bg: "bg-blue-50 dark:bg-blue-950",
    },
    {
      title: strings.dashboard.totalClasses,
      value: classCount,
      icon: School,
      loading: loadingClasses,
      color: "text-emerald-600",
      bg: "bg-emerald-50 dark:bg-emerald-950",
    },
    {
      title: strings.dashboard.totalSubjects,
      value: subjectCount,
      icon: BookOpen,
      loading: loadingSubjects,
      color: "text-amber-600",
      bg: "bg-amber-50 dark:bg-amber-950",
    },
  ];

  const quickActions = [
    { label: strings.dashboard.enterResults, href: "/keputusan", icon: FileText },
    { label: strings.dashboard.enterFeedback, href: "/maklum-balas", icon: MessageSquare },
    { label: strings.dashboard.viewAttendance, href: "/kehadiran", icon: CalendarCheck },
    { label: strings.dashboard.generateReport, href: "/laporan", icon: BarChart3 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <h2 className="text-2xl font-bold">
          {strings.dashboard.welcome}, {user?.name}
        </h2>
        <p className="text-muted-foreground">{strings.app.description}</p>
      </motion.div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {stats.map((stat) => (
          <motion.div key={stat.title} variants={item}>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`rounded-lg p-2 ${stat.bg}`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                {stat.loading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <p className="text-3xl font-bold">{stat.value}</p>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>{strings.dashboard.quickActions}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {quickActions.map((action) => (
                <Link key={action.href} href={action.href}>
                  <Button
                    variant="outline"
                    className="flex w-full items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <action.icon className="h-4 w-4" />
                      {action.label}
                    </div>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>{strings.dashboard.recentActivity}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {strings.common.noData}
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
