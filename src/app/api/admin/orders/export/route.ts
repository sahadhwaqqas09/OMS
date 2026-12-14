import { NextRequest, NextResponse } from "next/server";
import { listOrders } from "@/lib/db";
import { withAdminAuth } from "@/lib/security/admin-route";

function csvCell(val: unknown): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET(req: NextRequest) {
  return withAdminAuth(async () => {
    const sp = req.nextUrl.searchParams;
    const orders = await listOrders({
      search: sp.get("search") ?? undefined,
      paymentStatus: sp.get("paymentStatus") ?? undefined,
      deliveryStatus: sp.get("deliveryStatus") ?? undefined,
    });

    const header = [
      "Order ID",
      "Order Date",
      "Customer Name",
      "Customer Phone",
      "Customer Email",
      "Products & Volumes",
      "Total Amount (INR)",
      "Payment Status",
      "Payment ID",
      "Delivery Status",
      "Courier Partner",
      "AWB Number",
      "Receipt Preference",
      "Receipt Status",
      "Delivery Address",
    ].join(",");

    const rows = orders.map((o) => {
      const itemsText = (o.items ?? [])
        .map((i) => `${i.product_name} (${i.volume_label}) x${i.quantity}`)
        .join("; ");
      const addr = `${o.shipping_house}, ${o.shipping_street}, ${o.shipping_area}, ${o.shipping_city}, ${o.shipping_state} - ${o.shipping_pin_code}`;
      return [
        csvCell(o.order_number),
        csvCell(o.created_at),
        csvCell(o.customer_name),
        csvCell(o.customer_mobile),
        csvCell(o.customer_email),
        csvCell(itemsText),
        csvCell(o.total_amount_inr),
        csvCell(o.payment_status),
        csvCell(o.payment?.razorpay_payment_id ?? ""),
        csvCell(o.delivery_status),
        csvCell(o.shipment?.courier_partner ?? "DELHIVERY"),
        csvCell(o.shipment?.awb_number ?? ""),
        csvCell(o.receipt_preference ?? ""),
        csvCell(o.receipt_delivery_status ?? ""),
        csvCell(addr),
      ].join(",");
    });

    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ONE-MAN-SHOW-Orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  });
}
