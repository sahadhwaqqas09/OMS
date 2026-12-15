import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clearCart, createCodOrder, createPendingOrder, getCartByToken, writeAuditLog } from "@/lib/db";
import { envConfig, isRazorpayConfigured } from "@/lib/env";
import { createRazorpayOrder } from "@/lib/integrations/razorpay";
import { readCartToken } from "@/lib/security/cart-cookie";
import { createOrderAccessToken } from "@/lib/security/order-token";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";

const checkoutSchema = z.object({
  payment_method: z.enum(["razorpay", "cod"]).default("razorpay"),
  customer_name: z.string().trim().min(2, "Full name is required."),
  customer_mobile: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9][0-9]{9}$/, "Please enter a valid 10-digit Indian mobile number."),
  customer_email: z.string().trim().email("Valid email address is required."),
  shipping_house: z.string().trim().min(1, "House / building number is required."),
  shipping_street: z.string().trim().min(2, "Street address is required."),
  shipping_area: z.string().trim().min(2, "Area / locality is required."),
  shipping_city: z.string().trim().min(2, "City is required."),
  shipping_state: z.string().trim().min(2, "State is required."),
  shipping_pin_code: z.string().trim().regex(/^[0-9]{6}$/, "Valid 6-digit PIN code is required."),
  shipping_landmark: z.string().trim().optional(),
  delivery_instructions: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`checkout:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many checkout requests. Please wait briefly." },
        { status: 429 }
      );
    }

    const token = await readCartToken();
    if (!token) {
      return NextResponse.json({ error: "Your shopping bag is empty." }, { status: 400 });
    }

    const cart = await getCartByToken(token);
    if (cart.items.length === 0) {
      return NextResponse.json({ error: "Your shopping bag is empty." }, { status: 400 });
    }

    // Verify all selected volumes are still in stock
    for (const item of cart.items) {
      if (!item.is_available || item.stock_quantity < item.quantity) {
        return NextResponse.json(
          {
            error: `${item.product_name} (${item.volume_label}) no longer has ${item.quantity} units in stock.`,
          },
          { status: 400 }
        );
      }
    }

    const parsed = checkoutSchema.parse(await req.json());
    const { payment_method, ...customerFields } = parsed;

    // Cash on Delivery (COD) flow
    if (payment_method === "cod") {
      const order = await createCodOrder({
        ...customerFields,
        cart,
      });

      await clearCart(token);

      await writeAuditLog({
        actor_type: "customer",
        actor_email: order.customer_email,
        action: "COD_ORDER_CREATED",
        resource_type: "order",
        resource_id: order.order_number,
        details: { total_inr: order.total_amount_inr },
        ip_address: ip,
      });

      const accessToken = createOrderAccessToken(order.order_number);

      return NextResponse.json({
        paymentMethod: "cod",
        orderNumber: order.order_number,
        orderId: order.id,
        accessToken,
      });
    }

    // Razorpay Prepaid flow
    if (!isRazorpayConfigured()) {
      return NextResponse.json(
        {
          error:
            "Razorpay payment gateway is not configured yet. Please select Cash on Delivery (COD) or configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.",
          code: "RAZORPAY_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const receiptRef = `OMS-${Date.now()}`;

    const rpOrder = await createRazorpayOrder({
      amountInr: cart.total_amount_inr,
      receipt: receiptRef,
      notes: {
        customer_email: customerFields.customer_email,
        customer_mobile: customerFields.customer_mobile,
      },
    });

    const order = await createPendingOrder(
      {
        ...customerFields,
        cart,
      },
      rpOrder.id
    );

    return NextResponse.json({
      paymentMethod: "razorpay",
      orderNumber: order.order_number,
      orderId: order.id,
      razorpayOrderId: rpOrder.id,
      amountPaise: rpOrder.amount,
      currency: rpOrder.currency,
      razorpayKeyId: envConfig.razorpayKeyId,
      mode: envConfig.razorpayKeyId?.startsWith("rzp_live_") ? "live" : "test",
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.errors[0]?.message ?? "Invalid checkout details." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not initiate checkout." },
      { status: 500 }
    );
  }
}
