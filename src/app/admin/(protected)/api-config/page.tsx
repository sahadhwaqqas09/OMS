"use client";

import React, { useEffect, useState } from "react";
import type { IntegrationStatus } from "@/lib/types";

export default function AdminApiConfigPage() {
  const [status, setStatus] = useState<IntegrationStatus | null>(null);

  useEffect(() => {
    fetch("/api/admin/api-config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { integrations?: IntegrationStatus } | null) => {
        if (d?.integrations) setStatus(d.integrations);
      })
      .catch(() => {});
  }, []);

  if (!status) {
    return <p className="text-xs text-[#5C5363]">Loading integration diagnostics...</p>;
  }

  const cards = [
    {
      name: "Supabase (Database & Storage)",
      configured: status.supabase.configured,
      badge: status.supabase.configured ? "Connected" : "Safe Development Mode",
      envVars: ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_STORAGE_BUCKET"],
      detail: `Storage bucket: ${status.supabase.storageBucket}. Service-role key remains strictly server-side.`,
    },
    {
      name: "Razorpay (Payment Gateway)",
      configured: status.razorpay.configured,
      badge:
        status.razorpay.mode === "live"
          ? "Live Mode"
          : status.razorpay.mode === "test"
            ? "Test Mode"
            : "Not Configured",
      envVars: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"],
      detail: `Webhook verification: ${status.razorpay.webhookConfigured ? "Configured" : "Not Configured"}. Real checkout disabled until keys are set.`,
    },
    {
      name: "Delhivery (Official Delivery Partner)",
      configured: status.delhivery.configured,
      badge: status.delhivery.configured ? `Configured (${status.delhivery.env})` : "Not Configured",
      envVars: ["DELHIVERY_API_TOKEN", "DELHIVERY_ENV", "DELHIVERY_PICKUP_LOCATION", "DELHIVERY_ORIGIN_PIN"],
      detail: `Pickup location configured: ${status.delhivery.pickupLocationConfigured ? "Yes" : "No"}. Manual fallback active when unconfigured.`,
    },
    {
      name: "OTP / SMS Provider (Store Info Security)",
      configured: status.otp.configured,
      badge: status.otp.configured ? `Active (${status.otp.provider})` : "Not Configured",
      envVars: ["OTP_PROVIDER", "OTP_PROVIDER_API_KEY", "OTP_PROVIDER_ACCOUNT_SID", "OTP_PROVIDER_SENDER_ID"],
      detail: `Expiry: ${status.otp.expirySeconds}s · Cooldown: ${status.otp.resendCooldownSeconds}s · Max attempts: ${status.otp.maxAttempts}.`,
    },
    {
      name: "Email Provider (PDF Receipts & Password Reset)",
      configured: status.email.configured,
      badge: status.email.configured ? `Active (${status.email.provider})` : "Not Configured",
      envVars: ["EMAIL_PROVIDER", "EMAIL_PROVIDER_API_KEY", "EMAIL_FROM_ADDRESS", "EMAIL_FROM_NAME"],
      detail: "Supports Resend and SendGrid with PDF receipt attachments. Downloadable PDF fallback active when unconfigured.",
    },
    {
      name: "WhatsApp Business API (Post-Payment Receipts)",
      configured: status.whatsapp.configured,
      badge: status.whatsapp.configured ? `Active (${status.whatsapp.apiVersion})` : "Not Configured",
      envVars: ["WHATSAPP_API_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_BUSINESS_ACCOUNT_ID"],
      detail: "Dispatches official order receipts after Razorpay payment verification.",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
          Environment &amp; Credentials Readiness
        </p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">
          API Configuration
        </h1>
        <p className="mt-2 max-w-2xl text-xs text-[#5C5363]">
          Add your credentials to <code>.env.local</code> (or your deployment environment variables)
          and restart the server. Secret values are never exposed to the browser.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {cards.map((card) => (
          <div key={card.name} className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 className="font-serif-editorial text-2xl text-[#21102F]">{card.name}</h2>
              <span
                className={`border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${
                  card.configured
                    ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                    : "border-[#C5A46D] bg-[#F5EBDD] text-[#21102F]"
                }`}
              >
                {card.badge}
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#5C5363]">{card.detail}</p>
            <div className="mt-4 border-t border-[#C5A46D]/30 pt-3">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#35134F]">
                Required Environment Variable Names
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {card.envVars.map((v) => (
                  <code
                    key={v}
                    className="border border-[#C5A46D]/40 bg-[#F5EBDD]/60 px-2 py-0.5 text-[11px] text-[#21102F]"
                  >
                    {v}
                  </code>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
