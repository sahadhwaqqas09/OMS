import { NextRequest, NextResponse } from "next/server";
import { getOrderByNumber } from "@/lib/db";
import { getIntegrationStatus } from "@/lib/env";
import { getAdminSession } from "@/lib/security/admin-session";
import { verifyOrderAccessToken } from "@/lib/security/order-token";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await context.params;
    const token = req.nextUrl.searchParams.get("token");
    const admin = await getAdminSession();

    if (!admin && !verifyOrderAccessToken(orderNumber, token)) {
      return NextResponse.json(
        { error: "Authorization token required to view this order." },
        { status: 401 }
      );
    }

    const order = await getOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const integrations = getIntegrationStatus();

    return NextResponse.json({
      order: admin ? order : { ...order, internal_notes: undefined },
      receiptChannels: {
        whatsappConfigured: integrations.whatsapp.configured,
        emailConfigured: integrations.email.configured,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load order." },
      { status: 500 }
    );
  }
}
