import { NextRequest, NextResponse } from "next/server";
import { getOrderByNumber, getStoreSettings, recordReceiptDelivery } from "@/lib/db";
import { generateOrderReceiptPdfBuffer } from "@/lib/pdf/receipt";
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
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const order = await getOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const store = await getStoreSettings();
    const pdfBuffer = generateOrderReceiptPdfBuffer(order, store);

    if (req.nextUrl.searchParams.get("record") === "1" && !admin) {
      await recordReceiptDelivery({
        order_id: order.id,
        channel: "Downloaded",
        destination: "PDF Download",
        status: "downloaded",
      });
    }

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="ONE-MAN-SHOW-Receipt-${order.order_number}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate PDF receipt." },
      { status: 500 }
    );
  }
}
