import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Attendance from "@/models/Attendance";
import Student from "@/models/Student";
import { getSession } from "@/lib/auth";
import {
  fetchAttendanceRecords,
  fetchTodaySummary,
  fetchAttendanceStats,
} from "@/lib/attendance/provider";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") || "records";
    const classId = searchParams.get("classId") || undefined;
    const studentId = searchParams.get("studentId") || undefined;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const statsType = searchParams.get("type") || "monthly";

    if (session.role === "guru_kelas") {
      if (classId && session.assignedClassId && classId !== session.assignedClassId) {
        return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
      }
      if (studentId) {
        const student = await Student.findById(studentId);
        if (student && session.assignedClassId && student.classId.toString() !== session.assignedClassId) {
          return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
        }
      }
    }

    const effectiveClassId = session.role === "guru_kelas" && !classId
      ? session.assignedClassId || undefined
      : classId;

    if (mode === "today") {
      const summary = await fetchTodaySummary(effectiveClassId);
      return NextResponse.json({ today: summary });
    }

    if (mode === "stats") {
      const stats = await fetchAttendanceStats({
        type: statsType,
        classId: effectiveClassId,
        from: startDate,
        to: endDate,
      });
      return NextResponse.json({ stats });
    }

    const cachedFilter: Record<string, unknown> = {};
    if (studentId) {
      cachedFilter.studentId = studentId;
    } else if (effectiveClassId) {
      const students = await Student.find({ classId: effectiveClassId }).select("_id");
      cachedFilter.studentId = { $in: students.map((s) => s._id) };
    }
    if (startDate && endDate) {
      cachedFilter.date = { $gte: startDate, $lte: endDate };
    } else if (startDate) {
      cachedFilter.date = { $gte: startDate };
    } else if (endDate) {
      cachedFilter.date = { $lte: endDate };
    }

    const cached = await Attendance.find(cachedFilter)
      .populate("studentId", "name mykid classId")
      .sort({ date: -1 })
      .lean();

    const now = Date.now();
    const needsRefresh = cached.length === 0 ||
      cached.some((r) => now - new Date(r.fetchedAt).getTime() > CACHE_TTL_MS);

    if (needsRefresh) {
      try {
        const externalParams: Record<string, string> = {};
        if (effectiveClassId) externalParams.classId = effectiveClassId;
        if (startDate) externalParams.from = startDate;
        if (endDate) externalParams.to = endDate;
        externalParams.limit = "1000";

        const external = await fetchAttendanceRecords(externalParams);

        if (external.data.length > 0) {
          const bulkOps = external.data.map((rec) => ({
            updateOne: {
              filter: { studentId: rec.studentId, date: rec.date },
              update: {
                $set: {
                  status: rec.status,
                  fetchedAt: new Date(),
                  externalId: rec.id,
                  method: rec.method,
                },
                $setOnInsert: { studentId: rec.studentId, date: rec.date },
              },
              upsert: true,
            },
          }));

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await Attendance.bulkWrite(bulkOps as any);

          const refreshed = await Attendance.find(cachedFilter)
            .populate("studentId", "name mykid classId")
            .sort({ date: -1 })
            .lean();

          return NextResponse.json({ attendance: refreshed });
        }
      } catch {
        // External API unavailable, return cached data
      }
    }

    return NextResponse.json({ attendance: cached });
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

export async function POST(request: Request) {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const body = await request.json();
    const { classId, studentId, startDate, endDate } = body;

    const effectiveClassId = session.role === "guru_kelas" && !classId
      ? session.assignedClassId
      : classId;

    const externalParams: Record<string, string> = {};
    if (effectiveClassId) externalParams.classId = effectiveClassId;
    if (startDate) externalParams.from = startDate;
    if (endDate) externalParams.to = endDate;
    externalParams.limit = "1000";

    const external = await fetchAttendanceRecords(externalParams);

    if (external.data.length > 0) {
      const bulkOps = external.data.map((rec) => ({
        updateOne: {
          filter: { studentId: rec.studentId, date: rec.date },
          update: {
            $set: {
              status: rec.status,
              fetchedAt: new Date(),
              externalId: rec.id,
              method: rec.method,
            },
            $setOnInsert: { studentId: rec.studentId, date: rec.date },
          },
          upsert: true,
        },
      }));

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await Attendance.bulkWrite(bulkOps as any);
    }

    const filter: Record<string, unknown> = {};
    if (studentId) {
      filter.studentId = studentId;
    } else if (effectiveClassId) {
      const students = await Student.find({ classId: effectiveClassId }).select("_id");
      filter.studentId = { $in: students.map((s) => s._id) };
    }
    if (startDate && endDate) {
      filter.date = { $gte: startDate, $lte: endDate };
    }

    const records = await Attendance.find(filter)
      .populate("studentId", "name mykid classId")
      .sort({ date: -1 })
      .lean();

    return NextResponse.json({ attendance: records, synced: external.data.length });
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
