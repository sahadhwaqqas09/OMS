import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrderByRazorpayOrderId, markOrderPaymentFailed } from "@/lib/db";

const schema = z.object({
  razorpay_order_id: z.string().min(1),
  status: z.enum(["failed", "abandoned"]).default("failed"),
  reason: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = schema.parse(await req.json());
    const order = await getOrderByRazorpayOrderId(body.razorpay_order_id);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    await markOrderPaymentFailed({
      orderId: order.id,
      status: body.status,
      reason: body.reason,
    });
    return NextResponse.json({ recorded: true, orderNumber: order.order_number });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record payment state." },
      { status: 400 }
    );
  }
}
