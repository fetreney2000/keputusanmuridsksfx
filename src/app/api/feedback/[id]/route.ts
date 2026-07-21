import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Feedback from "@/models/Feedback";
import { getSession, canAccessClass } from "@/lib/auth";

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
    const feedback = await Feedback.findById(id)
      .populate("studentId", "name mykid")
      .populate("classId", "name")
      .populate("enteredBy", "name");

    if (!feedback) {
      return NextResponse.json({ error: "Maklum balas tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, feedback.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    return NextResponse.json({ feedback });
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
    const existing = await Feedback.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Maklum balas tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, existing.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const body = await request.json();
    const updated = await Feedback.findByIdAndUpdate(id, body, { new: true })
      .populate("studentId", "name mykid")
      .populate("classId", "name")
      .populate("enteredBy", "name");

    return NextResponse.json({ feedback: updated });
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
    const feedback = await Feedback.findById(id);
    if (!feedback) {
      return NextResponse.json({ error: "Maklum balas tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, feedback.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    await Feedback.findByIdAndDelete(id);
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
