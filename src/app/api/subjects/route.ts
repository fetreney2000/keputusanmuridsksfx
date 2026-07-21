import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Subject from "@/models/Subject";
import { getSession, requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await connectDB();
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Tidak dibenarkan" }, { status: 401 });
    }

    const subjects = await Subject.find().sort({ name: 1 });
    return NextResponse.json({ subjects });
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
    const { name, code } = body;

    if (!name || !code) {
      return NextResponse.json(
        { error: "Nama dan kod diperlukan" },
        { status: 400 }
      );
    }

    const existing = await Subject.findOne({ code });
    if (existing) {
      return NextResponse.json(
        { error: "Kod subjek sudah wujud" },
        { status: 409 }
      );
    }

    const subject = await Subject.create({ name, code });
    return NextResponse.json({ subject }, { status: 201 });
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
