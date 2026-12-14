import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  createOwnerVerification,
  getLatestVerificationForAdmin,
  getStoreSettings,
  writeAuditLog,
} from "@/lib/db";
import { envConfig, isEmailProviderConfigured, isOtpProviderConfigured } from "@/lib/env";
import { sendOwnerOtp } from "@/lib/integrations/notifications";
import { withAdminAuth } from "@/lib/security/admin-route";
import { generateNumericOtp, hashOtp, maskEmail, maskPhone } from "@/lib/security/crypto";
import { getClientIp } from "@/lib/security/rate-limit";

const storeInfoSchema = z.object({
  channel: z.enum(["sms", "email"]).default("sms"),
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
      const body = storeInfoSchema.parse(await req.json());
      const settings = await getStoreSettings();
      const ip = getClientIp(req.headers);

      // Block unverified updates if OTP provider / email provider is not configured
      if (body.channel === "sms" && !isOtpProviderConfigured()) {
        return NextResponse.json(
          {
            configured: false,
            error:
              "OTP/SMS verification provider is not configured. Sensitive store address and contact updates cannot be saved without active OTP verification.",
          },
          { status: 503 }
        );
      }
      if (body.channel === "email" && !isEmailProviderConfigured()) {
        return NextResponse.json(
          {
            configured: false,
            error:
              "Email OTP provider is not configured. Sensitive store address and contact updates cannot be saved without active OTP verification.",
          },
          { status: 503 }
        );
      }

      // Check verified owner destination (never allow changing verified owner contact directly here)
      const targetDestination =
        body.channel === "sms"
          ? settings.verified_owner_mobile || body.contact_mobile
          : settings.verified_owner_email || session.email;

      if (!targetDestination) {
        return NextResponse.json(
          { error: "No verified shop owner contact configured for OTP delivery." },
          { status: 400 }
        );
      }

      // Enforce resend cooldown
      const latest = await getLatestVerificationForAdmin(session.userId);
      if (latest && latest.status === "pending") {
        const elapsedSec = Math.floor((Date.now() - new Date(latest.last_sent_at).getTime()) / 1000);
        if (elapsedSec < envConfig.otpResendCooldownSeconds) {
          const wait = envConfig.otpResendCooldownSeconds - elapsedSec;
          return NextResponse.json(
            { error: `Please wait ${wait} seconds before requesting another OTP.` },
            { status: 429 }
          );
        }
      }

      const otpCode = generateNumericOtp(6);
      const { hash, salt } = hashOtp(otpCode);
      const expiresAt = new Date(Date.now() + envConfig.otpExpirySeconds * 1000).toISOString();
      const masked = body.channel === "sms" ? maskPhone(targetDestination) : maskEmail(targetDestination);

      const { channel: _ch, ...pendingPayload } = body;

      const dispatch = await sendOwnerOtp({
        channel: body.channel,
        destination: targetDestination,
        otpCode,
      });

      if (!dispatch.sent) {
        await writeAuditLog({
          actor_type: "admin",
          actor_id: session.userId,
          actor_email: session.email,
          action: "STORE_OTP_DISPATCH_FAILED",
          resource_type: "owner_verification",
          details: { channel: body.channel, reason: dispatch.error },
          ip_address: ip,
        });
        return NextResponse.json(
          { error: dispatch.error || "Failed to send verification OTP." },
          { status: 502 }
        );
      }

      const verification = await createOwnerVerification({
        admin_user_id: session.userId,
        channel: body.channel,
        destination_masked: masked,
        otp_hash: hash,
        salt,
        pending_payload: pendingPayload,
        max_attempts: envConfig.otpMaxAttempts,
        expires_at: expiresAt,
      });

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "STORE_OTP_SENT",
        resource_type: "owner_verification",
        resource_id: verification.id,
        details: { channel: body.channel, destination: masked },
        ip_address: ip,
      });

      return NextResponse.json({
        verificationId: verification.id,
        channel: body.channel,
        destinationMasked: masked,
        expiresAt,
        message: `A 6-digit OTP has been sent to ${masked}.`,
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return NextResponse.json({ error: err.errors[0]?.message ?? "Invalid store details." }, { status: 400 });
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "OTP request failed." },
        { status: 400 }
      );
    }
  });
}
