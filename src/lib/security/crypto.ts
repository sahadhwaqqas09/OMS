import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { envConfig } from "@/lib/env";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, original);
}

export function generateNumericOtp(digits = 6): string {
  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits) - 1;
  return String(crypto.randomInt(min, max + 1));
}

export function hashOtp(otp: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(otp, salt, 32).toString("hex");
  return { hash, salt };
}

export function verifyOtpHash(otp: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(otp, salt, 32);
  const expected = Buffer.from(storedHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

let devFallbackSecret: string | null = null;

export function getSessionSigningSecret(): string {
  if (envConfig.adminSessionSecret) {
    return envConfig.adminSessionSecret;
  }
  if (process.env.NODE_ENV === "production") {
    // Allow build phase, but warn strongly if missing at runtime
    return sha256Hex(process.env.SUPABASE_SERVICE_ROLE_KEY || "ephemeral-prod-unset");
  }
  if (!devFallbackSecret) {
    const devDir =
      process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
        ? path.join(os.tmpdir(), "oms-dev-data")
        : path.join(process.cwd(), ".dev-data");
    const secretFile = path.join(devDir, ".session-secret");
    try {
      if (fs.existsSync(secretFile)) {
        devFallbackSecret = fs.readFileSync(secretFile, "utf8").trim();
      } else {
        fs.mkdirSync(devDir, { recursive: true });
        devFallbackSecret = crypto.randomBytes(32).toString("hex");
        fs.writeFileSync(secretFile, devFallbackSecret, "utf8");
      }
    } catch {
      devFallbackSecret = crypto.randomBytes(32).toString("hex");
    }
  }
  return devFallbackSecret;
}

export function signHmac(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyHmac(payload: string, signatureHex: string, secret: string): boolean {
  const expectedHex = signHmac(payload, secret);
  const a = Buffer.from(expectedHex, "hex");
  const b = Buffer.from(signatureHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

export function maskPhone(phone: string): string {
  const clean = phone.replace(/\s+/g, "");
  if (clean.length <= 4) return "****";
  return `${clean.slice(0, 3)}******${clean.slice(-3)}`;
}
