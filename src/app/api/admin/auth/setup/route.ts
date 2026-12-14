import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { countAdminUsers, createAdminUser, writeAuditLog } from "@/lib/db";
import { envConfig } from "@/lib/env";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminCookieOptions,
} from "@/lib/security/admin-session";
import { hashPassword } from "@/lib/security/crypto";
import { getClientIp } from "@/lib/security/rate-limit";

const setupSchema = z.object({
  full_name: z.string().trim().min(2),
  username: z.string().trim().min(3).regex(/^[a-zA-Z0-9._-]+$/),
  email: z.string().trim().email(),
  password: z.string().min(8, "Password must be at least 8 characters."),
  setup_token: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const count = await countAdminUsers();
    if (count > 0) {
      return NextResponse.json(
        { error: "Administrator account already initialized. Please sign in." },
        { status: 403 }
      );
    }

    const body = setupSchema.parse(await req.json());
    if (envConfig.adminSetupToken && body.setup_token !== envConfig.adminSetupToken) {
      return NextResponse.json({ error: "Invalid administrator setup token." }, { status: 403 });
    }

    const passwordHash = hashPassword(body.password);
    const admin = await createAdminUser({
      full_name: body.full_name,
      username: body.username,
      email: body.email,
      password_hash: passwordHash,
      role: "owner",
    });

    await writeAuditLog({
      actor_type: "admin",
      actor_id: admin.id,
      actor_email: admin.email,
      action: "ADMIN_INITIAL_SETUP",
      resource_type: "admin_users",
      resource_id: admin.id,
      ip_address: getClientIp(req.headers),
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
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors[0]?.message ?? "Invalid input." }, { status: 400 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to initialize admin." },
      { status: 400 }
    );
  }
}
