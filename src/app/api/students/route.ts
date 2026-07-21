import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Student from "@/models/Student";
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

    const filter: Record<string, unknown> = {};

    if (classId) {
      if (!canAccessClass(session, classId)) {
        return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
      }
      filter.classId = classId;
    } else if (session.role === "guru_kelas" && session.assignedClassId) {
      filter.classId = session.assignedClassId;
    }

    const students = await Student.find(filter)
      .populate("classId", "name")
      .populate("subjectIds", "name code")
      .sort({ name: 1 });

    return NextResponse.json({ students });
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
    const { name, mykid, sex, classId, subjectIds } = body;

    if (!name || !mykid || !sex || !classId) {
      return NextResponse.json(
        { error: "Nama, MyKid, jantina dan kelas diperlukan" },
        { status: 400 }
      );
    }

    if (!canAccessClass(session, classId)) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    if (!/^\d{6}-\d{2}-\d{4}$/.test(mykid)) {
      return NextResponse.json(
        { error: "Format MyKid tidak sah. Contoh: 050101-01-1234" },
        { status: 400 }
      );
    }

    const existing = await Student.findOne({ mykid });
    if (existing) {
      return NextResponse.json(
        { error: "MyKid sudah wujud dalam sistem" },
        { status: 409 }
      );
    }

    const student = await Student.create({
      name,
      mykid,
      sex,
      classId,
      subjectIds: subjectIds || [],
    });

    return NextResponse.json({ student }, { status: 201 });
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
