import { NextResponse } from "next/server";
import { getLatestVerificationForAdmin, getStoreSettings } from "@/lib/db";
import { isEmailProviderConfigured, isOtpProviderConfigured } from "@/lib/env";
import { maskEmail, maskPhone } from "@/lib/security/crypto";
import { withAdminAuth } from "@/lib/security/admin-route";

export async function GET() {
  return withAdminAuth(async (session) => {
    const [settings, latestVerification] = await Promise.all([
      getStoreSettings(),
      getLatestVerificationForAdmin(session.userId),
    ]);

    const smsConfigured = isOtpProviderConfigured();
    const emailConfigured = isEmailProviderConfigured();

    return NextResponse.json({
      settings: {
        ...settings,
        verified_owner_mobile_masked: settings.verified_owner_mobile
          ? maskPhone(settings.verified_owner_mobile)
          : null,
        verified_owner_email_masked: settings.verified_owner_email
          ? maskEmail(settings.verified_owner_email)
          : null,
        verified_owner_mobile: undefined,
        verified_owner_email: undefined,
      },
      otpStatus: {
        smsConfigured,
        emailConfigured,
        verificationActive: smsConfigured || emailConfigured,
        hasVerifiedOwnerContact: Boolean(
          settings.verified_owner_mobile || settings.verified_owner_email
        ),
      },
      pendingVerification:
        latestVerification && latestVerification.status === "pending"
          ? {
              id: latestVerification.id,
              channel: latestVerification.channel,
              destination_masked: latestVerification.destination_masked,
              expires_at: latestVerification.expires_at,
              attempts: latestVerification.attempts,
              max_attempts: latestVerification.max_attempts,
            }
          : null,
    });
  });
}
