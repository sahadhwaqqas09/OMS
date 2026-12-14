import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminUser, listAdminUsers, writeAuditLog } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import { hashPassword } from "@/lib/security/crypto";
import { getClientIp } from "@/lib/security/rate-limit";

const createSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required."),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .regex(/^[a-zA-Z0-9._-]+$/, "Username may only contain letters, numbers, dots, underscores, and hyphens."),
  email: z.string().trim().email("Valid email address is required."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum(["owner", "manager"]).default("manager"),
});

export async function GET() {
  return withAdminAuth(async (session) => {
    const administrators = await listAdminUsers();
    return NextResponse.json({
      administrators,
      currentAdminId: session.userId,
    });
  });
}

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = createSchema.parse(await req.json());
      const passwordHash = hashPassword(body.password);

      const created = await createAdminUser({
        full_name: body.full_name,
        username: body.username,
        email: body.email,
        password_hash: passwordHash,
        role: body.role,
      });

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "ADMIN_USER_CREATED",
        resource_type: "admin_users",
        resource_id: created.id,
        details: {
          createdEmail: created.email,
          createdUsername: created.username,
          role: created.role,
        },
        ip_address: getClientIp(req.headers),
      });

      return NextResponse.json(
        {
          administrator: {
            id: created.id,
            email: created.email,
            username: created.username,
            full_name: created.full_name,
            role: created.role,
            is_active: created.is_active,
            last_login_at: created.last_login_at,
            created_at: created.created_at,
            updated_at: created.updated_at,
          },
        },
        { status: 201 }
      );
    } catch (err) {
      if (err instanceof z.ZodError) {
        return NextResponse.json(
          { error: err.errors[0]?.message ?? "Invalid administrator details." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not add administrator." },
        { status: 400 }
      );
    }
  });
}
