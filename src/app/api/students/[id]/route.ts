import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Student from "@/models/Student";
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
    const student = await Student.findById(id)
      .populate("classId", "name")
      .populate("subjectIds", "name code");

    if (!student) {
      return NextResponse.json({ error: "Pelajar tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, student.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    return NextResponse.json({ student });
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
    const existing = await Student.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Pelajar tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, existing.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const body = await request.json();

    if (body.mykid && body.mykid !== existing.mykid) {
      if (!/^\d{6}-\d{2}-\d{4}$/.test(body.mykid)) {
        return NextResponse.json(
          { error: "Format MyKid tidak sah. Contoh: 050101-01-1234" },
          { status: 400 }
        );
      }
      const duplicate = await Student.findOne({ mykid: body.mykid, _id: { $ne: id } });
      if (duplicate) {
        return NextResponse.json(
          { error: "MyKid sudah wujud dalam sistem" },
          { status: 409 }
        );
      }
    }

    if (body.classId && !canAccessClass(session, body.classId)) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    const updated = await Student.findByIdAndUpdate(id, body, { new: true })
      .populate("classId", "name")
      .populate("subjectIds", "name code");

    return NextResponse.json({ student: updated });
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
    const student = await Student.findById(id);
    if (!student) {
      return NextResponse.json({ error: "Pelajar tidak dijumpai" }, { status: 404 });
    }

    if (!canAccessClass(session, student.classId.toString())) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    await Student.findByIdAndDelete(id);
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
