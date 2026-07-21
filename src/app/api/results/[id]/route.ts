import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Result from "@/models/Result";
import { getSession, canAccessClass } from "@/lib/auth";
import { getExamGrade } from "@/lib/utils";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const { id } = await params;
    const result = await Result.findById(id)
      .populate("studentId", "name mykid")
      .populate("subjectId", "name code")
      .populate("classId", "name")
      .populate("enteredBy", "name");

    if (!result) {
      return NextResponse.json({ error: "Keputusan tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, result.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    return NextResponse.json({ result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Ralat pelayan dalaman" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const { id } = await params;
    const existing = await Result.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Keputusan tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, existing.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const body = await request.json();
    if (body.score !== undefined && !body.grade) {
      body.grade = getExamGrade(body.score);
    }

    const updated = await Result.findByIdAndUpdate(id, body, { new: true })
      .populate("studentId", "name mykid")
      .populate("subjectId", "name code")
      .populate("classId", "name")
      .populate("enteredBy", "name");

    return NextResponse.json({ result: updated });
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

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const { id } = await params;
    const result = await Result.findById(id);
    if (!result) {
      return NextResponse.json({ error: "Keputusan tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, result.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    await Result.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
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
