import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import { requireSession } from "@/lib/auth";

export async function GET() {
  try {
    await connectDB();
    const session = await requireSession();

    const user = await User.findById(session.userId).select("-passwordHash");
    if (!user) {
      return NextResponse.json({ error: "Pengguna tidak dijumpai" }, { status: 404 });
    }

    return NextResponse.json({ user });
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
