import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { findAdminByResetTokenHash, updateAdminUser, writeAuditLog } from "@/lib/db";
import { hashPassword, sha256Hex } from "@/lib/security/crypto";
import { getClientIp } from "@/lib/security/rate-limit";

const schema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export async function POST(req: NextRequest) {
  try {
    const { token, password } = schema.parse(await req.json());
    const tokenHash = sha256Hex(token);
    const admin = await findAdminByResetTokenHash(tokenHash);

    if (
      !admin ||
      !admin.reset_token_expires_at ||
      new Date(admin.reset_token_expires_at).getTime() < Date.now()
    ) {
      return NextResponse.json({ error: "Reset token is invalid or expired." }, { status: 400 });
    }

    await updateAdminUser(admin.id, {
      password_hash: hashPassword(password),
      reset_token_hash: null,
      reset_token_expires_at: null,
    });

    await writeAuditLog({
      actor_type: "admin",
      actor_id: admin.id,
      actor_email: admin.email,
      action: "ADMIN_PASSWORD_RESET_COMPLETED",
      resource_type: "admin_users",
      resource_id: admin.id,
      ip_address: getClientIp(req.headers),
    });

    return NextResponse.json({ success: true, message: "Password updated. You may now sign in." });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Password reset failed." },
      { status: 400 }
    );
  }
}
