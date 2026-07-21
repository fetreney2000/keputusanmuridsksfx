import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Class from "@/models/Class";
import { getSession, requireAdmin } from "@/lib/auth";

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
    const classDoc = await Class.findById(id);
    if (!classDoc) {
      return NextResponse.json({ error: "Kelas tidak dijumpai" }, { status: 404 });
    }

    if (
      session.role === "guru_kelas" &&
      session.assignedClassId !== classDoc._id.toString()
    ) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    return NextResponse.json({ class: classDoc });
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
    await requireAdmin();

    const { id } = await params;
    const body = await request.json();
    const updated = await Class.findByIdAndUpdate(id, body, { new: true });

    if (!updated) {
      return NextResponse.json({ error: "Kelas tidak dijumpai" }, { status: 404 });
    }

    return NextResponse.json({ class: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "Forbidden") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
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
    await requireAdmin();

    const { id } = await params;
    const deleted = await Class.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json({ error: "Kelas tidak dijumpai" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }
    if (error instanceof Error && error.message === "Forbidden") {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Ralat pelayan dalaman" },
      { status: 500 }
    );
  }
}
