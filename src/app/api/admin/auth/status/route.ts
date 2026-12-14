import { NextResponse } from "next/server";
import { countAdminUsers } from "@/lib/db";
import { getAdminSession } from "@/lib/security/admin-session";

export async function GET() {
  try {
    const [session, adminCount] = await Promise.all([getAdminSession(), countAdminUsers()]);
    return NextResponse.json({
      authenticated: Boolean(session),
      needsSetup: adminCount === 0,
      admin: session
        ? {
            userId: session.userId,
            email: session.email,
            username: session.username,
            fullName: session.fullName,
            role: session.role,
          }
        : null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Auth check failed." },
      { status: 500 }
    );
  }
}
