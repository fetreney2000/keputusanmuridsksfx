import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Class from "@/models/Class";
import { getSession, requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const filter: Record<string, unknown> = {};
    if (session.role === "guru_kelas" && session.assignedClassId) {
      filter._id = session.assignedClassId;
    }

    const classes = await Class.find(filter).sort({ academicYear: -1, name: 1 });
    return NextResponse.json({ classes });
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
    await requireAdmin();

    const body = await request.json();
    const { name, guruKelasId, academicYear } = body;

    if (!name || !academicYear) {
      return NextResponse.json(
        { error: "Nama dan tahun akademik diperlukan" },
        { status: 400 }
      );
    }

    const newClass = await Class.create({ name, guruKelasId, academicYear });
    return NextResponse.json({ class: newClass }, { status: 201 });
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
