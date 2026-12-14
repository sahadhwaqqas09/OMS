import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { findAdminByIdentifier, updateAdminUser, writeAuditLog } from "@/lib/db";
import { envConfig, isEmailProviderConfigured } from "@/lib/env";
import { sendTransactionalEmail } from "@/lib/integrations/notifications";
import { generateOpaqueToken, sha256Hex } from "@/lib/security/crypto";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const schema = z.object({
  email: z.string().trim().email(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`admin-reset:${ip}`, 5, 10 * 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many reset requests. Please wait." }, { status: 429 });
    }

    if (!isEmailProviderConfigured()) {
      return NextResponse.json(
        {
          configured: false,
          error:
            "Email provider is not configured yet. Configure EMAIL_PROVIDER credentials to dispatch administrator password reset links.",
        },
        { status: 503 }
      );
    }

    const { email } = schema.parse(await req.json());
    const admin = await findAdminByIdentifier(email);

    if (admin) {
      const rawToken = generateOpaqueToken(24);
      const tokenHash = sha256Hex(rawToken);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      await updateAdminUser(admin.id, {
        reset_token_hash: tokenHash,
        reset_token_expires_at: expiresAt,
      });

      const resetUrl = `${envConfig.siteUrl}/admin/reset-password?token=${rawToken}`;
      await sendTransactionalEmail({
        to: admin.email,
        subject: "ONE MAN SHOW PERFUMES — Administrator Password Reset",
        html: `
          <div style="font-family: Georgia, serif; padding:24px; border:1px solid #C5A46D;">
            <h2 style="color:#35134F;">ONE MAN SHOW PERFUMES</h2>
            <p style="font-family: sans-serif;">A password reset was requested for your administrator account.</p>
            <p><a href="${resetUrl}" style="background:#35134F; color:#FFFDF8; padding:12px 20px; text-decoration:none;">Reset Password</a></p>
            <p style="font-family: sans-serif; font-size:12px;">This link expires in 30 minutes.</p>
          </div>
        `,
      });

      await writeAuditLog({
        actor_type: "admin",
        actor_id: admin.id,
        actor_email: admin.email,
        action: "ADMIN_PASSWORD_RESET_REQUESTED",
        resource_type: "admin_users",
        resource_id: admin.id,
        ip_address: ip,
      });
    }

    return NextResponse.json({
      success: true,
      message: "If an administrator account matches that email, a password reset link has been sent.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Reset request failed." },
      { status: 400 }
    );
  }
}
