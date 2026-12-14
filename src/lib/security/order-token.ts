import { getSessionSigningSecret, signHmac, verifyHmac } from "./crypto";

export function createOrderAccessToken(orderNumber: string): string {
  return signHmac(`order:${orderNumber.toUpperCase()}`, getSessionSigningSecret());
}

export function verifyOrderAccessToken(orderNumber: string, token: string | null | undefined): boolean {
  if (!token) return false;
  return verifyHmac(`order:${orderNumber.toUpperCase()}`, token, getSessionSigningSecret());
}
