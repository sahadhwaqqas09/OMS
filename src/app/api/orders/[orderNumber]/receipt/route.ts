import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrderByNumber, getStoreSettings, recordReceiptDelivery } from "@/lib/db";
import { isEmailProviderConfigured, isWhatsappConfigured } from "@/lib/env";
import { sendTransactionalEmail, sendWhatsAppReceipt } from "@/lib/integrations/notifications";
import { generateOrderReceiptPdfBuffer } from "@/lib/pdf/receipt";
import { verifyOrderAccessToken } from "@/lib/security/order-token";

const receiptRequestSchema = z.object({
  token: z.string().min(1),
  channel: z.enum(["WhatsApp", "Email", "Skipped"]),
  whatsappNumber: z.string().trim().optional(),
  email: z.string().trim().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await context.params;
    const body = receiptRequestSchema.parse(await req.json());

    if (!verifyOrderAccessToken(orderNumber, body.token)) {
      return NextResponse.json({ error: "Invalid order access token." }, { status: 401 });
    }

    const order = await getOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (order.payment_status !== "Paid") {
      return NextResponse.json(
        { error: "Receipts can only be dispatched for verified paid orders." },
        { status: 400 }
      );
    }

    if (body.channel === "Skipped") {
      await recordReceiptDelivery({
        order_id: order.id,
        channel: "Skipped",
        destination: null,
        status: "skipped",
      });
      return NextResponse.json({
        success: true,
        status: "skipped",
        message: "Receipt delivery skipped. Your order has been saved.",
      });
    }

    if (body.channel === "WhatsApp") {
      const targetPhone = body.whatsappNumber || order.customer_mobile;
      // Validate country code included (e.g., +919820000100)
      const cleaned = targetPhone.replace(/[\s-]/g, "");
      if (!/^\+[1-9][0-9]{7,14}$/.test(cleaned)) {
        return NextResponse.json(
          {
            error:
              "Please enter a valid WhatsApp number including country code (e.g. +919820000100).",
          },
          { status: 400 }
        );
      }

      if (!isWhatsappConfigured()) {
        await recordReceiptDelivery({
          order_id: order.id,
          channel: "WhatsApp",
          destination: cleaned,
          status: "not_configured",
          error_message: "WhatsApp Business API is not configured.",
        });
        return NextResponse.json(
          {
            sent: false,
            configured: false,
            error:
              "WhatsApp Business API credentials are not configured yet. Please download your PDF receipt below instead.",
          },
          { status: 503 }
        );
      }

      const itemsSummary = (order.items ?? [])
        .map((i) => `${i.product_name} (${i.volume_label}) x${i.quantity}`)
        .join(", ");

      const dispatch = await sendWhatsAppReceipt({
        toPhoneWithCountryCode: cleaned,
        customerName: order.customer_name,
        orderNumber: order.order_number,
        totalAmountInr: order.total_amount_inr,
        itemsSummary,
        paymentId: order.payment?.razorpay_payment_id ?? "Verified",
      });

      await recordReceiptDelivery({
        order_id: order.id,
        channel: "WhatsApp",
        destination: cleaned,
        status: dispatch.sent ? "sent" : "failed",
        provider_message_id: dispatch.providerMessageId ?? null,
        error_message: dispatch.error ?? null,
      });

      if (!dispatch.sent) {
        return NextResponse.json(
          { sent: false, configured: true, error: dispatch.error || "WhatsApp send failed." },
          { status: 502 }
        );
      }

      return NextResponse.json({
        sent: true,
        configured: true,
        message: `Receipt successfully sent via WhatsApp to ${cleaned}.`,
      });
    }

    // Email channel with PDF attachment
    const targetEmail = body.email || order.customer_email;
    if (!z.string().email().safeParse(targetEmail).success) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    if (!isEmailProviderConfigured()) {
      await recordReceiptDelivery({
        order_id: order.id,
        channel: "Email",
        destination: targetEmail,
        status: "not_configured",
        error_message: "Email provider is not configured.",
      });
      return NextResponse.json(
        {
          sent: false,
          configured: false,
          error:
            "Email provider credentials are not configured yet. Please download your PDF receipt below instead.",
        },
        { status: 503 }
      );
    }

    const store = await getStoreSettings();
    const pdfBuffer = generateOrderReceiptPdfBuffer(order, store);

    const dispatch = await sendTransactionalEmail({
      to: targetEmail,
      subject: `ONE MAN SHOW PERFUMES — Official Receipt (${order.order_number})`,
      html: `
        <div style="font-family: Georgia, serif; background:#FFFDF8; color:#211C24; padding:32px; border:1px solid #C5A46D;">
          <h2 style="color:#35134F; letter-spacing:2px; margin:0 0 12px;">ONE MAN SHOW PERFUMES</h2>
          <p style="font-family: sans-serif; font-size:14px;">Dear ${order.customer_name},</p>
          <p style="font-family: sans-serif; font-size:14px;">Thank you for your order <strong>${order.order_number}</strong>. Your official PDF receipt is attached to this email.</p>
          <p style="font-family: sans-serif; font-size:14px;">Total Paid: <strong>INR ${order.total_amount_inr.toLocaleString("en-IN")}</strong></p>
        </div>
      `,
      attachments: [
        {
          filename: `ONE-MAN-SHOW-Receipt-${order.order_number}.pdf`,
          contentBase64: pdfBuffer.toString("base64"),
        },
      ],
    });

    await recordReceiptDelivery({
      order_id: order.id,
      channel: "Email",
      destination: targetEmail,
      status: dispatch.sent ? "sent" : "failed",
      provider_message_id: dispatch.providerMessageId ?? null,
      error_message: dispatch.error ?? null,
    });

    if (!dispatch.sent) {
      return NextResponse.json(
        { sent: false, configured: true, error: dispatch.error || "Email delivery failed." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      sent: true,
      configured: true,
      message: `PDF receipt successfully sent to ${targetEmail}.`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process receipt request." },
      { status: 400 }
    );
  }
}
