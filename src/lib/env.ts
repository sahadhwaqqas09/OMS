
import type { IntegrationStatus } from "./types";

function nonEmpty(val: string | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const envConfig = {
  get siteUrl() {
    return nonEmpty(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000";
  },

  get adminSessionSecret() {
    return nonEmpty(process.env.ADMIN_SESSION_SECRET);
  },

  get adminSetupToken() {
    return nonEmpty(process.env.ADMIN_SETUP_TOKEN);
  },

  // SUPABASE CONFIGURATION
  get supabaseUrl() {
    return nonEmpty(process.env.SUPABASE_URL);
  },

  get supabaseAnonKey() {
    return nonEmpty(process.env.SUPABASE_ANON_KEY);
  },

  get supabaseServiceRoleKey() {
    return nonEmpty(process.env.SUPABASE_SERVICE_ROLE_KEY);
  },

  get supabaseStorageBucket() {
    return nonEmpty(process.env.SUPABASE_STORAGE_BUCKET) ?? "product-images";
  },

  // RAZORPAY CONFIGURATION
  get razorpayKeyId() {
    return nonEmpty(process.env.RAZORPAY_KEY_ID);
  },

  get razorpayKeySecret() {
    return nonEmpty(process.env.RAZORPAY_KEY_SECRET);
  },

  get razorpayWebhookSecret() {
    return nonEmpty(process.env.RAZORPAY_WEBHOOK_SECRET);
  },

  // DELHIVERY CONFIGURATION
  get delhiveryToken() {
    return nonEmpty(process.env.DELHIVERY_API_TOKEN);
  },

  get delhiveryEnv(): "staging" | "production" {
    return process.env.DELHIVERY_ENV === "production" ? "production" : "staging";
  },

  get delhiveryPickupLocation() {
    return nonEmpty(process.env.DELHIVERY_PICKUP_LOCATION);
  },

  get delhiveryOriginPin() {
    return nonEmpty(process.env.DELHIVERY_ORIGIN_PIN);
  },

  // OTP CONFIGURATION
  get otpProvider() {
    return nonEmpty(process.env.OTP_PROVIDER);
  },

  get otpApiKey() {
    return nonEmpty(process.env.OTP_PROVIDER_API_KEY);
  },

  get otpAccountSid() {
    return nonEmpty(process.env.OTP_PROVIDER_ACCOUNT_SID);
  },

  get otpSenderId() {
    return nonEmpty(process.env.OTP_PROVIDER_SENDER_ID);
  },

  get otpExpirySeconds() {
    return Number(process.env.OTP_EXPIRY_SECONDS || "300");
  },

  get otpResendCooldownSeconds() {
    return Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || "60");
  },

  get otpMaxAttempts() {
    return Number(process.env.OTP_MAX_ATTEMPTS || "5");
  },

  // EMAIL CONFIGURATION
  get emailProvider() {
    return nonEmpty(process.env.EMAIL_PROVIDER);
  },

  get emailApiKey() {
    return nonEmpty(process.env.EMAIL_PROVIDER_API_KEY);
  },

  get emailFromAddress() {
    return nonEmpty(process.env.EMAIL_FROM_ADDRESS);
  },

  get emailFromName() {
    return nonEmpty(process.env.EMAIL_FROM_NAME) ?? "ONE MAN SHOW PERFUMES";
  },

  // WHATSAPP CONFIGURATION
  get whatsappApiToken() {
    return nonEmpty(process.env.WHATSAPP_API_TOKEN);
  },

  get whatsappPhoneNumberId() {
    return nonEmpty(process.env.WHATSAPP_PHONE_NUMBER_ID);
  },

  get whatsappApiVersion() {
    return nonEmpty(process.env.WHATSAPP_API_VERSION) ?? "v21.0";
  },

  get whatsappTemplateName() {
    return nonEmpty(process.env.WHATSAPP_RECEIPT_TEMPLATE_NAME) ?? "order_receipt";
  },
};

// SUPABASE STATUS
// Full backend configuration requires all three credentials.
export function isSupabaseConfigured(): boolean {
  return Boolean(
    envConfig.supabaseUrl &&
    envConfig.supabaseAnonKey &&
    envConfig.supabaseServiceRoleKey
  );
}

// Browser-safe Supabase configuration
export function isSupabasePublicConfigured(): boolean {
  return Boolean(
    envConfig.supabaseUrl &&
    envConfig.supabaseAnonKey
  );
}

// RAZORPAY STATUS
export function isRazorpayConfigured(): boolean {
  return Boolean(envConfig.razorpayKeyId && envConfig.razorpayKeySecret);
}

// DELHIVERY STATUS
export function isDelhiveryConfigured(): boolean {
  return Boolean(envConfig.delhiveryToken);
}

// OTP STATUS
export function isOtpProviderConfigured(): boolean {
  return Boolean(envConfig.otpProvider && envConfig.otpApiKey);
}

// EMAIL STATUS
export function isEmailProviderConfigured(): boolean {
  return Boolean(
    envConfig.emailProvider &&
    envConfig.emailApiKey &&
    envConfig.emailFromAddress
  );
}

// WHATSAPP STATUS
export function isWhatsappConfigured(): boolean {
  return Boolean(
    envConfig.whatsappApiToken &&
    envConfig.whatsappPhoneNumberId
  );
}

// INTEGRATION STATUS
export function getIntegrationStatus(): IntegrationStatus {
  const rpKey = envConfig.razorpayKeyId;
  const rpConfigured = isRazorpayConfigured();

  const rpMode: "test" | "live" | "unconfigured" = !rpConfigured
    ? "unconfigured"
    : rpKey?.startsWith("rzp_live_")
      ? "live"
      : "test";

  return {
    supabase: {
      configured: isSupabaseConfigured(),
      storageBucket: envConfig.supabaseStorageBucket,
      mode: isSupabaseConfigured() ? "live" : "safe_development_mode",
    },

    razorpay: {
      configured: rpConfigured,
      mode: rpMode,
      webhookConfigured: Boolean(envConfig.razorpayWebhookSecret),
    },

    delhivery: {
      configured: isDelhiveryConfigured(),
      env: envConfig.delhiveryEnv,
      pickupLocationConfigured: Boolean(envConfig.delhiveryPickupLocation),
    },

    otp: {
      configured: isOtpProviderConfigured(),
      provider: envConfig.otpProvider,
      expirySeconds: envConfig.otpExpirySeconds,
      resendCooldownSeconds: envConfig.otpResendCooldownSeconds,
      maxAttempts: envConfig.otpMaxAttempts,
    },

    email: {
      configured: isEmailProviderConfigured(),
      provider: envConfig.emailProvider,
      fromAddress: envConfig.emailFromAddress,
    },

    whatsapp: {
      configured: isWhatsappConfigured(),
      apiVersion: envConfig.whatsappApiVersion,
    },
  };
}
