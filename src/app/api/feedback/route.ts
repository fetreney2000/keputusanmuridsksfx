import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Feedback from "@/models/Feedback";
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
    const studentId = searchParams.get("studentId");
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

    if (studentId) filter.studentId = studentId;
    if (examName) filter.examName = examName;

    const feedbacks = await Feedback.find(filter)
      .populate("studentId", "name mykid")
      .populate("classId", "name")
      .populate("enteredBy", "name")
      .sort({ enteredAt: -1 });

    return NextResponse.json({ feedbacks });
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
    const { studentId, classId, feedbackText, examName } = body;

    if (!studentId || !classId || !feedbackText || !examName) {
      return NextResponse.json(
        { error: "Semua medan diperlukan" },
        { status: 400 }
      );
    }

    if (!canAccessClass(session, classId)) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const feedback = await Feedback.create({
      studentId,
      classId,
      feedbackText,
      examName,
      enteredBy: session.userId,
      enteredAt: new Date(),
    });

    return NextResponse.json({ feedback }, { status: 201 });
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
