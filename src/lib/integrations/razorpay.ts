import crypto from "node:crypto";
import Razorpay from "razorpay";
import { envConfig, isRazorpayConfigured } from "@/lib/env";

export interface RazorpayOrderResult {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export async function createRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderResult> {
  if (!isRazorpayConfigured()) {
    throw new Error("RAZORPAY_NOT_CONFIGURED");
  }
  const instance = new Razorpay({
    key_id: envConfig.razorpayKeyId!,
    key_secret: envConfig.razorpayKeySecret!,
  });

  const amountPaise = Math.round(params.amountInr * 100);
  const order = await instance.orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt: params.receipt,
    notes: params.notes,
  });

  return {
    id: order.id,
    amount: Number(order.amount),
    currency: order.currency,
    receipt: order.receipt ?? params.receipt,
    status: order.status,
  };
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  if (!isRazorpayConfigured()) return false;
  const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto
    .createHmac("sha256", envConfig.razorpayKeySecret!)
    .update(body)
    .digest("hex");

  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(params.razorpaySignature, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(rawBody: string, headerSignature: string): boolean {
  if (!envConfig.razorpayWebhookSecret) return false;
  const expected = crypto
    .createHmac("sha256", envConfig.razorpayWebhookSecret)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(headerSignature, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
