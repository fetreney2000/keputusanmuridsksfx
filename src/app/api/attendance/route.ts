import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Attendance from "@/models/Attendance";
import Student from "@/models/Student";
import Class from "@/models/Class";
import { getSession } from "@/lib/auth";
import {
  fetchAttendanceRecords,
  fetchTodaySummary,
  fetchAttendanceStats,
  fetchExternalStudents,
  fetchExternalClasses,
  type ExternalStudent,
} from "@/lib/attendance/provider";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface LocalStudent {
  _id: string | { toString(): string };
  name: string;
  classId?: { name?: string } | string | null;
}

async function buildStudentMapping(
  externalStudents: ExternalStudent[],
  localStudents: LocalStudent[]
): Promise<Map<string, string>> {
  const extClassMap = new Map<string, string>();
  try {
    const extClasses = await fetchExternalClasses();
    for (const c of extClasses.data) {
      extClassMap.set(c.id, c.name.trim().toLowerCase());
    }
  } catch {
    // fallback: no class name resolution
  }

  const localByNameClass = new Map<string, string>();
  for (const ls of localStudents) {
    const className = typeof ls.classId === "object" && ls.classId !== null && "name" in ls.classId
      ? ls.classId.name || ""
      : "";
    const key = `${ls.name.trim().toLowerCase()}|${className.trim().toLowerCase()}`;
    const id = typeof ls._id === "string" ? ls._id : ls._id.toString();
    localByNameClass.set(key, id);
  }

  const mapping = new Map<string, string>();
  for (const es of externalStudents) {
    const resolvedClassName = es.className?.trim()
      ? es.className.trim().toLowerCase()
      : extClassMap.get(es.classId) || "";

    const byNameClass = `${es.studentName.trim().toLowerCase()}|${resolvedClassName}`;
    if (localByNameClass.has(byNameClass)) {
      mapping.set(es.id, localByNameClass.get(byNameClass)!);
      continue;
    }

    for (const [key, localId] of localByNameClass) {
      const [localName] = key.split("|");
      if (localName === es.studentName.trim().toLowerCase()) {
        mapping.set(es.id, localId);
        break;
      }
    }
  }

  return mapping;
}

async function resolveExternalClassId(localClassId: string): Promise<string | null> {
  try {
    const localClass = await Class.findById(localClassId).lean();
    if (!localClass) return null;
    const localName = localClass.name.trim().toLowerCase();

    const extClasses = await fetchExternalClasses();
    const match = extClasses.data.find(
      (c) => c.name.trim().toLowerCase() === localName
    );
    return match?.id || null;
  } catch {
    return null;
  }
}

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
      try {
        const summary = await fetchTodaySummary(effectiveClassId);
        return NextResponse.json({ today: summary });
      } catch {
        return NextResponse.json({ today: null });
      }
    }

    if (mode === "stats") {
      try {
        const stats = await fetchAttendanceStats({
          type: statsType,
          classId: effectiveClassId,
          from: startDate,
          to: endDate,
        });
        return NextResponse.json({ stats });
      } catch {
        return NextResponse.json({ stats: null });
      }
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
        const extClassId = effectiveClassId
          ? await resolveExternalClassId(effectiveClassId)
          : undefined;

        const externalParams: Record<string, string> = {};
        if (extClassId) externalParams.classId = extClassId;
        if (startDate) externalParams.from = startDate;
        if (endDate) externalParams.to = endDate;
        externalParams.includeAbsent = "true";
        externalParams.limit = "1000";

        const external = await fetchAttendanceRecords(externalParams);

        if (external.data.length > 0) {
          const localStudents = await Student.find(
            effectiveClassId ? { classId: effectiveClassId } : {}
          ).populate("classId", "name").lean() as unknown as LocalStudent[];

          const localByName = new Map<string, string>();
          for (const ls of localStudents) {
            const id = typeof ls._id === "string" ? ls._id : ls._id.toString();
            localByName.set(ls.name.trim().toLowerCase(), id);
          }

          const mapping = new Map<string, string>();
          for (const rec of external.data) {
            if (rec.studentName && localByName.has(rec.studentName.trim().toLowerCase())) {
              mapping.set(rec.studentId, localByName.get(rec.studentName.trim().toLowerCase())!);
            }
          }

          if (mapping.size === 0) {
            const extStudentIds = [...new Set(external.data.map((r) => r.studentId))];
            let externalStudents: ExternalStudent[] = [];
            try {
              const extResp = await fetchExternalStudents({ limit: "1000" });
              externalStudents = extResp.data.filter((s) => extStudentIds.includes(s.id));
            } catch {
              externalStudents = extStudentIds.map((id) => ({
                id, studentName: "", sex: "L" as const, classId: "", className: null, qrCode: "",
                isActive: true, createdAt: "", updatedAt: "",
              }));
            }
            const fallbackMapping = await buildStudentMapping(externalStudents, localStudents);
            for (const [k, v] of fallbackMapping) {
              mapping.set(k, v);
            }
          }

          const bulkOps = external.data
            .filter((rec) => mapping.has(rec.studentId))
            .map((rec) => ({
              updateOne: {
                filter: { studentId: mapping.get(rec.studentId), date: rec.date },
                update: {
                  $set: {
                    status: rec.status,
                    fetchedAt: new Date(),
                    externalId: rec.id,
                    method: rec.method || null,
                  },
                  $setOnInsert: {
                    studentId: mapping.get(rec.studentId),
                    date: rec.date,
                  },
                },
                upsert: true,
              },
            }));

          if (bulkOps.length > 0) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            await Attendance.bulkWrite(bulkOps as any);
          }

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

    const extClassId = effectiveClassId
      ? await resolveExternalClassId(effectiveClassId)
      : undefined;

    const externalParams: Record<string, string> = {};
    if (extClassId) externalParams.classId = extClassId;
    if (startDate) externalParams.from = startDate;
    if (endDate) externalParams.to = endDate;
    externalParams.includeAbsent = "true";
    externalParams.limit = "1000";

    const external = await fetchAttendanceRecords(externalParams);

    if (external.data.length > 0) {
      const localStudents = await Student.find(
        effectiveClassId ? { classId: effectiveClassId } : {}
      ).populate("classId", "name").lean() as unknown as LocalStudent[];

      const localByName = new Map<string, string>();
      for (const ls of localStudents) {
        const id = typeof ls._id === "string" ? ls._id : ls._id.toString();
        localByName.set(ls.name.trim().toLowerCase(), id);
      }

      const mapping = new Map<string, string>();
      for (const rec of external.data) {
        if (rec.studentName && localByName.has(rec.studentName.trim().toLowerCase())) {
          mapping.set(rec.studentId, localByName.get(rec.studentName.trim().toLowerCase())!);
        }
      }

      if (mapping.size === 0) {
        const extStudentIds = [...new Set(external.data.map((r) => r.studentId))];
        let externalStudents: ExternalStudent[] = [];
        try {
          const extResp = await fetchExternalStudents({ limit: "1000" });
          externalStudents = extResp.data.filter((s) => extStudentIds.includes(s.id));
        } catch {
          externalStudents = extStudentIds.map((id) => ({
            id, studentName: "", sex: "L" as const, classId: "", className: null, qrCode: "",
            isActive: true, createdAt: "", updatedAt: "",
          }));
        }
        const fallbackMapping = await buildStudentMapping(externalStudents, localStudents);
        for (const [k, v] of fallbackMapping) {
          mapping.set(k, v);
        }
      }

      const bulkOps = external.data
        .filter((rec) => mapping.has(rec.studentId))
        .map((rec) => ({
          updateOne: {
            filter: { studentId: mapping.get(rec.studentId), date: rec.date },
            update: {
              $set: {
                status: rec.status,
                fetchedAt: new Date(),
                externalId: rec.id,
                method: rec.method || null,
              },
              $setOnInsert: {
                studentId: mapping.get(rec.studentId),
                date: rec.date,
              },
            },
            upsert: true,
          },
        }));

      if (bulkOps.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await Attendance.bulkWrite(bulkOps as any);
      }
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
