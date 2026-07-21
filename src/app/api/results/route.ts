import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Result from "@/models/Result";
import { getSession, canAccessClass } from "@/lib/auth";
import { getExamGrade } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const classId = searchParams.get("classId");
    const subjectId = searchParams.get("subjectId");
    const examName = searchParams.get("examName");

    const filter: Record<string, unknown> = {};

    if (classId) {
      if (!canAccessClass(session, classId)) {
        return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
      }
      filter.classId = classId;
    } else if (session.role === "guru_kelas" && session.assignedClassId) {
      filter.classId = session.assignedClassId;
    }

    if (subjectId) filter.subjectId = subjectId;
    if (examName) filter.examName = examName;

    const results = await Result.find(filter)
      .populate("studentId", "name mykid")
      .populate("subjectId", "name code")
      .populate("classId", "name")
      .populate("enteredBy", "name")
      .sort({ enteredAt: -1 });

    return NextResponse.json({ results });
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
    const enteredBy = session.userId;

    if (Array.isArray(body.results)) {
      for (const r of body.results) {
        if (!r.classId || !canAccessClass(session, r.classId)) {
          return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
        }
        if (r.score !== undefined && !r.grade) {
          r.grade = getExamGrade(r.score);
        }
        r.enteredBy = enteredBy;
        r.enteredAt = new Date();
      }

      const created = await Result.insertMany(body.results);
      return NextResponse.json({ results: created }, { status: 201 });
    }

    const { studentId, subjectId, examName, score, grade, classId } = body;

    if (!studentId || !subjectId || !examName || score === undefined || !classId) {
      return NextResponse.json(
        { error: "Semua medan diperlukan" },
        { status: 400 }
      );
    }

    if (!canAccessClass(session, classId)) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const finalGrade = grade || getExamGrade(score);

    const result = await Result.create({
      studentId,
      subjectId,
      examName,
      score,
      grade: finalGrade,
      classId,
      enteredBy,
      enteredAt: new Date(),
    });

    return NextResponse.json({ result }, { status: 201 });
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
