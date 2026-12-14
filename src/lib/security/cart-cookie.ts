import { cookies } from "next/headers";
import { generateOpaqueToken } from "@/lib/security/crypto";

export const CART_COOKIE_NAME = "oms_cart_token";

export async function getOrCreateCartToken(): Promise<{ token: string; isNew: boolean }> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(CART_COOKIE_NAME)?.value;
  if (existing && /^[a-f0-9]{32,64}$/.test(existing)) {
    return { token: existing, isNew: false };
  }
  return { token: generateOpaqueToken(24), isNew: true };
}

export async function readCartToken(): Promise<string | null> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(CART_COOKIE_NAME)?.value;
  if (existing && /^[a-f0-9]{32,64}$/.test(existing)) {
    return existing;
  }
  return null;
}

export function getCartCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  };
}
