import {
  envConfig,
  isEmailProviderConfigured,
  isOtpProviderConfigured,
  isWhatsappConfigured,
} from "@/lib/env";

export interface DispatchResult {
  sent: boolean;
  configured: boolean;
  providerMessageId?: string;
  error?: string;
}

/**
 * Dispatches an OTP via configured SMS provider (Twilio or MSG91) or configured Email provider.
 * Never simulates success when credentials are missing.
 */
export async function sendOwnerOtp(params: {
  channel: "sms" | "email";
  destination: string;
  otpCode: string;
}): Promise<DispatchResult> {
  if (params.channel === "sms") {
    if (!isOtpProviderConfigured()) {
      return {
        sent: false,
        configured: false,
        error: "OTP/SMS provider credentials are not configured.",
      };
    }

    const provider = envConfig.otpProvider!.toLowerCase();
    if (provider === "twilio") {
      if (!envConfig.otpAccountSid || !envConfig.otpSenderId) {
        return {
          sent: false,
          configured: false,
          error: "Twilio requires OTP_PROVIDER_ACCOUNT_SID and OTP_PROVIDER_SENDER_ID.",
        };
      }
      const auth = Buffer.from(`${envConfig.otpAccountSid}:${envConfig.otpApiKey}`).toString("base64");
      const body = new URLSearchParams({
        To: params.destination,
        From: envConfig.otpSenderId,
        Body: `ONE MAN SHOW PERFUMES: Your verification OTP to update Store Information is ${params.otpCode}. Valid for ${Math.round(envConfig.otpExpirySeconds / 60)} minutes.`,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${envConfig.otpAccountSid}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: body.toString(),
        }
      );
      const data = (await res.json()) as { sid?: string; message?: string };
      if (!res.ok) {
        return { sent: false, configured: true, error: data.message || "Twilio SMS failed." };
      }
      return { sent: true, configured: true, providerMessageId: data.sid };
    }

    if (provider === "msg91") {
      const res = await fetch("https://control.msg91.com/api/v5/otp", {
        method: "POST",
        headers: {
          authkey: envConfig.otpApiKey!,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          template_id: process.env.OTP_TEMPLATE_ID || "",
          mobile: params.destination.replace(/^\+/, ""),
          otp: params.otpCode,
        }),
      });
      const data = (await res.json()) as { type?: string; message?: string; request_id?: string };
      if (!res.ok || data.type === "error") {
        return { sent: false, configured: true, error: data.message || "MSG91 SMS failed." };
      }
      return { sent: true, configured: true, providerMessageId: data.request_id };
    }

    return {
      sent: false,
      configured: true,
      error: `Unsupported OTP_PROVIDER "${envConfig.otpProvider}". Supported: twilio, msg91.`,
    };
  }

  // Email OTP channel
  if (!isEmailProviderConfigured()) {
    return {
      sent: false,
      configured: false,
      error: "Email provider credentials are not configured.",
    };
  }

  return sendTransactionalEmail({
    to: params.destination,
    subject: "ONE MAN SHOW PERFUMES — Store Security Verification OTP",
    html: `
      <div style="font-family: Georgia, serif; background:#FFFDF8; color:#211C24; padding:32px; border:1px solid #C5A46D;">
        <h2 style="color:#35134F; letter-spacing:2px; margin:0 0 16px;">ONE MAN SHOW PERFUMES</h2>
        <p style="font-family: sans-serif; font-size:14px;">Use the following one-time verification code to approve changes to your Store Information:</p>
        <p style="font-size:28px; font-weight:bold; letter-spacing:6px; color:#35134F; border:1px solid #C5A46D; display:inline-block; padding:12px 24px; background:#F5EBDD;">${params.otpCode}</p>
        <p style="font-family: sans-serif; font-size:12px; color:#666;">This code expires in ${Math.round(envConfig.otpExpirySeconds / 60)} minutes. If you did not request this update, review your administrator audit log immediately.</p>
      </div>
    `,
  });
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; contentBase64: string }>;
}): Promise<DispatchResult> {
  if (!isEmailProviderConfigured()) {
    return {
      sent: false,
      configured: false,
      error: "Email provider is not configured.",
    };
  }

  const provider = envConfig.emailProvider!.toLowerCase();

  if (provider === "resend") {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${envConfig.emailApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `${envConfig.emailFromName} <${envConfig.emailFromAddress}>`,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        attachments: params.attachments?.map((a) => ({
          filename: a.filename,
          content: a.contentBase64,
        })),
      }),
    });
    const data = (await res.json()) as { id?: string; message?: string };
    if (!res.ok) {
      return { sent: false, configured: true, error: data.message || "Resend email failed." };
    }
    return { sent: true, configured: true, providerMessageId: data.id };
  }

  if (provider === "sendgrid") {
    const res = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${envConfig.emailApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: params.to }] }],
        from: { email: envConfig.emailFromAddress, name: envConfig.emailFromName },
        subject: params.subject,
        content: [{ type: "text/html", value: params.html }],
        attachments: params.attachments?.map((a) => ({
          content: a.contentBase64,
          filename: a.filename,
          type: "application/pdf",
          disposition: "attachment",
        })),
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      return { sent: false, configured: true, error: errText || "SendGrid email failed." };
    }
    return {
      sent: true,
      configured: true,
      providerMessageId: res.headers.get("x-message-id") ?? "sendgrid-accepted",
    };
  }

  return {
    sent: false,
    configured: true,
    error: `Unsupported EMAIL_PROVIDER "${envConfig.emailProvider}". Supported: resend, sendgrid.`,
  };
}

export async function sendWhatsAppReceipt(params: {
  toPhoneWithCountryCode: string;
  customerName: string;
  orderNumber: string;
  totalAmountInr: number;
  itemsSummary: string;
  paymentId: string;
}): Promise<DispatchResult> {
  if (!isWhatsappConfigured()) {
    return {
      sent: false,
      configured: false,
      error: "WhatsApp Business API credentials are not configured.",
    };
  }

  const normalizedPhone = params.toPhoneWithCountryCode.replace(/[^0-9]/g, "");
  const url = `https://graph.facebook.com/${envConfig.whatsappApiVersion}/${envConfig.whatsappPhoneNumberId}/messages`;

  const messageText = [
    "ONE MAN SHOW PERFUMES — Official Receipt",
    `Order ID: ${params.orderNumber}`,
    `Payment ID: ${params.paymentId}`,
    `Customer: ${params.customerName}`,
    `Items: ${params.itemsSummary}`,
    `Total Paid: INR ${params.totalAmountInr.toLocaleString("en-IN")}`,
    "Thank you for choosing ONE MAN SHOW PERFUMES.",
  ].join("\n");

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${envConfig.whatsappApiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: normalizedPhone,
      type: "text",
      text: { body: messageText },
    }),
  });

  const data = (await res.json()) as {
    messages?: Array<{ id?: string }>;
    error?: { message?: string };
  };

  if (!res.ok || !data.messages?.[0]?.id) {
    return {
      sent: false,
      configured: true,
      error: data.error?.message || "WhatsApp Business API dispatch failed.",
    };
  }

  return {
    sent: true,
    configured: true,
    providerMessageId: data.messages[0].id,
  };
}
