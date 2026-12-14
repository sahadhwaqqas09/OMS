import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  applySensitiveStoreInfoUpdate,
  getVerificationById,
  updateVerificationRecord,
  writeAuditLog,
} from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";
import { verifyOtpHash } from "@/lib/security/crypto";
import { getClientIp } from "@/lib/security/rate-limit";

const verifySchema = z.object({
  verificationId: z.string().min(1),
  otp: z.string().trim().regex(/^[0-9]{6}$/, "Please enter the 6-digit OTP."),
});

export async function POST(req: NextRequest) {
  return withAdminAuth(async (session) => {
    try {
      const body = verifySchema.parse(await req.json());
      const ip = getClientIp(req.headers);

      const verification = await getVerificationById(body.verificationId);
      if (!verification || verification.admin_user_id !== session.userId) {
        return NextResponse.json({ error: "Verification request not found." }, { status: 404 });
      }

      if (verification.status !== "pending") {
        return NextResponse.json(
          { error: `This verification request is already ${verification.status}.` },
          { status: 400 }
        );
      }

      if (new Date(verification.expires_at).getTime() < Date.now()) {
        await updateVerificationRecord(verification.id, { status: "expired" });
        await writeAuditLog({
          actor_type: "admin",
          actor_id: session.userId,
          actor_email: session.email,
          action: "STORE_OTP_EXPIRED",
          resource_type: "owner_verification",
          resource_id: verification.id,
          ip_address: ip,
        });
        return NextResponse.json({ error: "OTP has expired. Please request a new code." }, { status: 400 });
      }

      if (verification.attempts >= verification.max_attempts) {
        await updateVerificationRecord(verification.id, { status: "locked" });
        return NextResponse.json(
          { error: "Maximum OTP verification attempts exceeded. Request a new OTP." },
          { status: 429 }
        );
      }

      const valid = verifyOtpHash(body.otp, verification.salt, verification.otp_hash);
      if (!valid) {
        const nextAttempts = verification.attempts + 1;
        const nextStatus = nextAttempts >= verification.max_attempts ? "locked" : "pending";
        await updateVerificationRecord(verification.id, {
          attempts: nextAttempts,
          status: nextStatus,
        });
        await writeAuditLog({
          actor_type: "admin",
          actor_id: session.userId,
          actor_email: session.email,
          action: "STORE_OTP_FAILED",
          resource_type: "owner_verification",
          resource_id: verification.id,
          details: { attempts: nextAttempts },
          ip_address: ip,
        });
        return NextResponse.json(
          {
            error:
              nextStatus === "locked"
                ? "Incorrect OTP. Maximum attempts reached; please request a new OTP."
                : `Incorrect OTP. ${verification.max_attempts - nextAttempts} attempts remaining.`,
          },
          { status: 400 }
        );
      }

      await updateVerificationRecord(verification.id, {
        status: "verified",
        verified_at: new Date().toISOString(),
      });

      const updatedSettings = await applySensitiveStoreInfoUpdate(verification.pending_payload);

      await writeAuditLog({
        actor_type: "admin",
        actor_id: session.userId,
        actor_email: session.email,
        action: "STORE_INFO_VERIFIED_AND_SAVED",
        resource_type: "store_settings",
        resource_id: verification.id,
        details: { channel: verification.channel },
        ip_address: ip,
      });

      return NextResponse.json({
        verified: true,
        message: "OTP verified. Store Information has been updated and saved.",
        settings: updatedSettings,
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return NextResponse.json({ error: err.errors[0]?.message ?? "Invalid OTP." }, { status: 400 });
      }
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "OTP verification failed." },
        { status: 400 }
      );
    }
  });
}
