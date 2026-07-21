import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, toZonedTime } from "date-fns-tz";
import { ms } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const MYT_TIMEZONE = "Asia/Kuala_Lumpur";

export function toMYT(date: Date | string): Date {
  return toZonedTime(new Date(date), MYT_TIMEZONE);
}

export function formatMYT(
  date: Date | string,
  fmt: string = "dd/MM/yyyy"
): string {
  return format(toZonedTime(new Date(date), MYT_TIMEZONE), fmt, {
    timeZone: MYT_TIMEZONE,
    locale: ms,
  });
}

export function formatMYTDateTime(date: Date | string): string {
  return formatMYT(date, "dd/MM/yyyy HH:mm");
}

export function formatMYTTime(date: Date | string): string {
  return formatMYT(date, "HH:mm");
}

export function todayMYT(): string {
  const now = new Date();
  return format(toZonedTime(now, MYT_TIMEZONE), "yyyy-MM-dd", {
    timeZone: MYT_TIMEZONE,
  });
}

export function getExamGrade(score: number): string {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B+";
  if (score >= 60) return "B";
  if (score >= 50) return "C+";
  if (score >= 40) return "C";
  if (score >= 30) return "D";
  if (score >= 20) return "E";
  return "G";
}

export function getGradeColor(grade: string): string {
  switch (grade) {
    case "A+":
    case "A":
      return "text-emerald-600";
    case "B+":
    case "B":
      return "text-blue-600";
    case "C+":
    case "C":
      return "text-amber-600";
    case "D":
      return "text-orange-600";
    case "E":
    case "G":
      return "text-red-600";
    default:
      return "text-muted-foreground";
  }
}
