import { NextResponse } from "next/server";
import { requireAdminSession, type AdminSessionPayload } from "./admin-session";

export async function withAdminAuth(
  handler: (session: AdminSessionPayload) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const session = await requireAdminSession();
    return await handler(session);
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED_ADMIN") {
      return NextResponse.json({ error: "Administrator authentication required." }, { status: 401 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Server error." },
      { status: 500 }
    );
  }
}
