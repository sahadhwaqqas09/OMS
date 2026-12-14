import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { findAdminByIdentifier, updateAdminUser, writeAuditLog } from "@/lib/db";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminCookieOptions,
} from "@/lib/security/admin-session";
import { verifyPassword } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Email or username is required."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`admin-login:${ip}`, 10, 5 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many login attempts. Try again in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const body = loginSchema.parse(await req.json());
    const admin = await findAdminByIdentifier(body.identifier);

    if (!admin || !admin.is_active || !verifyPassword(body.password, admin.password_hash)) {
      await writeAuditLog({
        actor_type: "system",
        actor_email: body.identifier,
        action: "ADMIN_LOGIN_FAILED",
        resource_type: "admin_users",
        ip_address: ip,
      });
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }

    await updateAdminUser(admin.id, { last_login_at: new Date().toISOString() });
    await writeAuditLog({
      actor_type: "admin",
      actor_id: admin.id,
      actor_email: admin.email,
      action: "ADMIN_LOGIN_SUCCESS",
      resource_type: "admin_users",
      resource_id: admin.id,
      ip_address: ip,
    });

    const token = createAdminSessionToken({
      userId: admin.id,
      email: admin.email,
      username: admin.username,
      fullName: admin.full_name,
      role: admin.role,
    });

    const res = NextResponse.json({
      success: true,
      admin: {
        userId: admin.id,
        email: admin.email,
        username: admin.username,
        fullName: admin.full_name,
        role: admin.role,
      },
    });
    res.cookies.set(ADMIN_COOKIE_NAME, token, getAdminCookieOptions());
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication failed." },
      { status: 400 }
    );
  }
}
