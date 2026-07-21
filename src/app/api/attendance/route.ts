import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Attendance from "@/models/Attendance";
import Student from "@/models/Student";
import { getSession, canAccessClass } from "@/lib/auth";
import { getAttendanceProvider } from "@/lib/attendance/provider";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const filter: Record<string, unknown> = {};

    if (studentId) {
      const student = await Student.findById(studentId);
      if (student && !canAccessClass(session, student.classId.toString())) {
        return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
      }
      filter.studentId = studentId;
    } else if (session.role === "guru_kelas" && session.assignedClassId) {
      const students = await Student.find({ classId: session.assignedClassId }).select("_id");
      filter.studentId = { $in: students.map((s) => s._id) };
    }

    if (startDate && endDate) {
      filter.date = { $gte: startDate, $lte: endDate };
    } else if (startDate) {
      filter.date = { $gte: startDate };
    } else if (endDate) {
      filter.date = { $lte: endDate };
    }

    const records = await Attendance.find(filter)
      .populate("studentId", "name mykid classId")
      .sort({ date: -1 });

    const now = new Date();
    const stale = records.filter(
      (r) => now.getTime() - new Date(r.fetchedAt).getTime() > CACHE_TTL_MS
    );

    if (stale.length > 0 && studentId) {
      const student = await Student.findById(studentId);
      if (student) {
        const provider = getAttendanceProvider();
        const dates = [...new Set(stale.map((r) => r.date))].sort();
        const freshData = await provider.fetchAttendance(
          [student.mykid],
          dates[0],
          dates[dates.length - 1]
        );

        for (const record of freshData) {
          await Attendance.findOneAndUpdate(
            { studentId, date: record.date },
            { status: record.status, fetchedAt: new Date() },
            { upsert: true }
          );
        }

        const updated = await Attendance.find(filter)
          .populate("studentId", "name mykid classId")
          .sort({ date: -1 });

        return NextResponse.json({ attendance: updated });
      }
    }

    return NextResponse.json({ attendance: records });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Ralat pelayan dalaman" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const body = await request.json();
    const { studentId, startDate, endDate } = body;

    if (!studentId) {
      return NextResponse.json(
        { error: "ID pelajar diperlukan" },
        { status: 400 }
      );
    }

    const student = await Student.findById(studentId);
    if (!student) {
      return NextResponse.json({ error: "Pelajar tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, student.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const provider = getAttendanceProvider();
    const today = new Date().toISOString().split("T")[0];
    const start = startDate || today;
    const end = endDate || today;

    const freshData = await provider.fetchAttendance(
      [student.mykid],
      start,
      end
    );

    const upserted = [];
    for (const record of freshData) {
      const doc = await Attendance.findOneAndUpdate(
        { studentId, date: record.date },
        { status: record.status, fetchedAt: new Date() },
        { upsert: true, new: true }
      );
      upserted.push(doc);
    }

    return NextResponse.json({ attendance: upserted });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Ralat pelayan dalaman" },
      { status: 500 }
    );
  }
}
