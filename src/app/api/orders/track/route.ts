import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrderByNumber } from "@/lib/db";
import { createOrderAccessToken } from "@/lib/security/order-token";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const trackSchema = z.object({
  orderNumber: z.string().trim().min(4),
  contact: z.string().trim().min(4),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`track:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many tracking lookups. Please try again in a minute." },
        { status: 429 }
      );
    }

    const { orderNumber, contact } = trackSchema.parse(await req.json());
    const order = await getOrderByNumber(orderNumber);

    if (!order) {
      return NextResponse.json(
        { error: "No matching order found. Please verify your Order ID and contact details." },
        { status: 404 }
      );
    }

    const normContact = contact.toLowerCase().replace(/\s+/g, "");
    const normEmail = order.customer_email.toLowerCase().trim();
    const normMobile = order.customer_mobile.replace(/[^0-9]/g, "").slice(-10);
    const normInputDigits = normContact.replace(/[^0-9]/g, "").slice(-10);

    const emailMatches = normContact === normEmail;
    const phoneMatches = normInputDigits.length === 10 && normInputDigits === normMobile;

    if (!emailMatches && !phoneMatches) {
      return NextResponse.json(
        { error: "No matching order found. Please verify your Order ID and contact details." },
        { status: 404 }
      );
    }

    const accessToken = createOrderAccessToken(order.order_number);
    return NextResponse.json({
      order: {
        ...order,
        internal_notes: undefined, // Never expose admin internal notes to customer
      },
      accessToken,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid tracking request." },
      { status: 400 }
    );
  }
}
