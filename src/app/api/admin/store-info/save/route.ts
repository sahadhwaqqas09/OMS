import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  applySensitiveStoreInfoUpdate,
  findAdminByIdentifier,
  writeAuditLog,
} from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import { verifyPassword } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const saveSchema = z.object({
  admin_password: z.string().min(1, "Administrator password is required to save store changes."),
  store_name: z.string().trim().min(2),
  business_address: z.string().trim().min(4),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  pin_code: z.string().trim().regex(/^[0-9]{6}$/, "Valid 6-digit PIN code required."),
  contact_mobile: z.string().trim().min(8),
  whatsapp_number: z.string().trim().min(8),
  contact_email: z.string().trim().email(),
  support_info: z.string().trim().optional().default(""),
  business_hours: z.string().trim().optional().default(""),
  google_maps_link: z.string().trim().optional().default(""),
  instagram_url: z.string().trim().optional().default(""),
  facebook_url: z.string().trim().optional().default(""),
  twitter_url: z.string().trim().optional().default(""),
});

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const ip = getClientIp(req.headers);
      const rl = checkRateLimit(`store-save:${session.userId}:${ip}`, 10, 5 * 60_000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: `Too many password attempts. Please try again in ${rl.retryAfterSeconds}s.` },
          { status: 429 }
        );
      }

      const body = saveSchema.parse(await req.json());
      const admin = await findAdminByIdentifier(session.email);

      if (!admin || !admin.is_active || !verifyPassword(body.admin_password, admin.password_hash)) {
        await writeAuditLog({
          actor_type: "admin",
          actor_id: session.userId,
          actor_email: session.email,
          action: "STORE_INFO_PASSWORD_FAILED",
          resource_type: "store_settings",
          ip_address: ip,
        });
        return NextResponse.json(
          { error: "Incorrect administrator password. Store information was not updated." },
          { status: 401 }
        );
      }

      const { admin_password: _pw, ...storePatch } = body;
      const updated = await applySensitiveStoreInfoUpdate(storePatch);

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "STORE_INFO_PASSWORD_VERIFIED_AND_SAVED",
        resource_type: "store_settings",
        details: { city: updated.city, pin_code: updated.pin_code },
        ip_address: ip,
      });

      return NextResponse.json({
        saved: true,
        message: "Administrator password verified. Store Information has been updated.",
        settings: updated,
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return NextResponse.json(
          { error: err.errors[0]?.message ?? "Invalid store information." },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Could not save store information." },
        { status: 400 }
      );
    }
  });
}
