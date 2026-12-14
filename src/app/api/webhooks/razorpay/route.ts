import { NextRequest, NextResponse } from "next/server";
import {
  getOrderByRazorpayOrderId,
  markOrderPaidAndDecrementStock,
  markOrderPaymentFailed,
  writeAuditLog,
} from "@/lib/db";
import { envConfig } from "@/lib/env";
import { verifyRazorpayWebhookSignature } from "@/lib/integrations/razorpay";

export async function POST(req: NextRequest) {
  try {
    if (!envConfig.razorpayWebhookSecret) {
      return NextResponse.json(
        { error: "Razorpay webhook secret is not configured." },
        { status: 503 }
      );
    }

    const signature = req.headers.get("x-razorpay-signature");
    if (!signature) {
      return NextResponse.json({ error: "Missing webhook signature." }, { status: 400 });
    }

    const rawBody = await req.text();
    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
    }

    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            method?: string;
            error_description?: string;
          };
        };
      };
    };

    const paymentEntity = event.payload?.payment?.entity;
    const rpOrderId = paymentEntity?.order_id;
    const rpPaymentId = paymentEntity?.id;

    if (!rpOrderId) {
      return NextResponse.json({ received: true });
    }

    const order = await getOrderByRazorpayOrderId(rpOrderId);
    if (!order) {
      return NextResponse.json({ received: true });
    }

    if (event.event === "payment.captured" || event.event === "order.paid") {
      if (rpPaymentId) {
        const { alreadyProcessed } = await markOrderPaidAndDecrementStock({
          orderId: order.id,
          razorpayOrderId: rpOrderId,
          razorpayPaymentId: rpPaymentId,
          razorpaySignature: null,
          method: paymentEntity?.method ?? null,
          rawPayload: event as Record<string, unknown>,
        });
        if (!alreadyProcessed) {
          await writeAuditLog({
            actor_type: "webhook",
            action: "RAZORPAY_WEBHOOK_CAPTURED",
            resource_type: "order",
            resource_id: order.order_number,
            details: { event: event.event, razorpay_payment_id: rpPaymentId },
          });
        }
      }
    } else if (event.event === "payment.failed") {
      await markOrderPaymentFailed({
        orderId: order.id,
        status: "failed",
        reason: paymentEntity?.error_description,
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook processing error." },
      { status: 500 }
    );
  }
}
