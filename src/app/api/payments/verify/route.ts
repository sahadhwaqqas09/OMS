import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  clearCart,
  getOrderByRazorpayOrderId,
  markOrderPaidAndDecrementStock,
  writeAuditLog,
} from "@/lib/db";
import { isRazorpayConfigured } from "@/lib/env";
import { verifyRazorpayPaymentSignature } from "@/lib/integrations/razorpay";
import { readCartToken } from "@/lib/security/cart-cookie";
import { createOrderAccessToken } from "@/lib/security/order-token";
import { getClientIp } from "@/lib/security/rate-limit";

const verifySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        { error: "Razorpay gateway is not configured." },
        { status: 503 }
      );
    }

    const body = verifySchema.parse(await req.json());
    const valid = verifyRazorpayPaymentSignature({
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
      razorpaySignature: body.razorpay_signature,
    });

    if (!valid) {
      await writeAuditLog({
        actor_type: "system",
        action: "PAYMENT_SIGNATURE_FAILED",
        resource_type: "payment",
        resource_id: body.razorpay_order_id,
        details: { razorpay_payment_id: body.razorpay_payment_id },
        ip_address: getClientIp(req.headers),
      });
      return NextResponse.json(
        { error: "Payment signature verification failed. Order has not been confirmed." },
        { status: 400 }
      );
    }

    const order = await getOrderByRazorpayOrderId(body.razorpay_order_id);
    if (!order) {
      return NextResponse.json({ error: "Matching order record not found." }, { status: 404 });
    }

    const { order: updated, alreadyProcessed } = await markOrderPaidAndDecrementStock({
      orderId: order.id,
      razorpayOrderId: body.razorpay_order_id,
      razorpayPaymentId: body.razorpay_payment_id,
      razorpaySignature: body.razorpay_signature,
    });

    const cartToken = await readCartToken();
    if (cartToken) {
      await clearCart(cartToken);
    }

    if (!alreadyProcessed) {
      await writeAuditLog({
        actor_type: "customer",
        actor_email: updated.customer_email,
        action: "PAYMENT_VERIFIED",
        resource_type: "order",
        resource_id: updated.order_number,
        details: {
          razorpay_order_id: body.razorpay_order_id,
          razorpay_payment_id: body.razorpay_payment_id,
          total_inr: updated.total_amount_inr,
        },
        ip_address: getClientIp(req.headers),
      });
    }

    const accessToken = createOrderAccessToken(updated.order_number);

    return NextResponse.json({
      verified: true,
      alreadyProcessed,
      orderNumber: updated.order_number,
      accessToken,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment verification error." },
      { status: 400 }
    );
  }
}
