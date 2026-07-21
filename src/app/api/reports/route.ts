import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Result from "@/models/Result";
import Feedback from "@/models/Feedback";
import Attendance from "@/models/Attendance";
import Student from "@/models/Student";
import { getSession, canAccessClass } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get("classId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const reportType = searchParams.get("reportType") || "results";

    if (classId && !canAccessClass(session, classId)) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const effectiveClassId = classId || (session.role === "guru_kelas" ? session.assignedClassId : null);

    if (reportType === "results") {
      const filter: Record<string, unknown> = {};
      if (effectiveClassId) filter.classId = effectiveClassId;
      if (startDate || endDate) {
        filter.enteredAt = {};
        if (startDate) (filter.enteredAt as Record<string, Date>).$gte = new Date(startDate);
        if (endDate) (filter.enteredAt as Record<string, Date>).$lte = new Date(endDate);
      }

      const results = await Result.find(filter)
        .populate("studentId", "name mykid")
        .populate("subjectId", "name code")
        .populate("classId", "name")
        .sort({ enteredAt: -1 });

      const byStudent: Record<string, { student: unknown; results: unknown[]; avgScore: number }> = {};
      for (const r of results) {
        const sid = r.studentId?._id?.toString() || r.studentId?.toString();
        if (!byStudent[sid]) {
          byStudent[sid] = { student: r.studentId, results: [], avgScore: 0 };
        }
        byStudent[sid].results.push(r);
      }
      for (const key of Object.keys(byStudent)) {
        const scores = byStudent[key].results.map((r: unknown) => (r as { score: number }).score);
        byStudent[key].avgScore = scores.length > 0 ? scores.reduce((a: number, b: number) => a + b, 0) / scores.length : 0;
      }

      return NextResponse.json({ reportType, data: Object.values(byStudent) });
    }

    if (reportType === "attendance") {
      let studentIds: string[] | null = null;
      if (effectiveClassId) {
        const students = await Student.find({ classId: effectiveClassId }).select("_id");
        studentIds = students.map((s) => s._id.toString());
      }

      const filter: Record<string, unknown> = {};
      if (studentIds) filter.studentId = { $in: studentIds };
      if (startDate || endDate) {
        filter.date = {};
        if (startDate) (filter.date as Record<string, string>).$gte = startDate;
        if (endDate) (filter.date as Record<string, string>).$lte = endDate;
      }

      const records = await Attendance.find(filter)
        .populate("studentId", "name mykid")
        .sort({ date: -1 });

      const summary: Record<string, { student: unknown; hadir: number; tidak_hadir: number; lewat: number; dikecualikan: number; total: number }> = {};
      for (const r of records) {
        const sid = r.studentId?._id?.toString() || r.studentId?.toString();
        if (!summary[sid]) {
          summary[sid] = { student: r.studentId, hadir: 0, tidak_hadir: 0, lewat: 0, dikecualikan: 0, total: 0 };
        }
        summary[sid][r.status]++;
        summary[sid].total++;
      }

      return NextResponse.json({ reportType, data: Object.values(summary) });
    }

    if (reportType === "feedback") {
      const filter: Record<string, unknown> = {};
      if (effectiveClassId) filter.classId = effectiveClassId;
      if (startDate || endDate) {
        filter.enteredAt = {};
        if (startDate) (filter.enteredAt as Record<string, Date>).$gte = new Date(startDate);
        if (endDate) (filter.enteredAt as Record<string, Date>).$lte = new Date(endDate);
      }

      const feedbacks = await Feedback.find(filter)
        .populate("studentId", "name mykid")
        .populate("classId", "name")
        .populate("enteredBy", "name")
        .sort({ enteredAt: -1 });

      return NextResponse.json({ reportType, data: feedbacks });
    }

    return NextResponse.json(
      { error: "Jenis laporan tidak sah. Gunakan: results, attendance, feedback" },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Ralat pelayan dalaman" },
      { status: 500 }
    );
  }
}
