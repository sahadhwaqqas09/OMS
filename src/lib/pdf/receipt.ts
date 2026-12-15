import { jsPDF } from "jspdf";
import type { Order, StoreSettings } from "@/lib/types";

export function generateOrderReceiptPdfBuffer(order: Order, store: StoreSettings): Buffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  // Brand header band (#35134F)
  doc.setFillColor(53, 19, 79);
  doc.rect(0, 0, 210, 34, "F");

  doc.setTextColor(245, 235, 221);
  doc.setFont("times", "bold");
  doc.setFontSize(18);
  doc.text("ONE MAN SHOW PERFUMES", 18, 16);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(197, 164, 109);
  doc.text("OFFICIAL PAYMENT RECEIPT & TAX INVOICE SUMMARY", 18, 24);

  const isCod = order.payment?.gateway === "cod" || order.payment?.method === "cod";

  // Right side order badge
  doc.setTextColor(255, 253, 248);
  doc.setFontSize(10);
  doc.text(`ORDER: ${order.order_number}`, 192, 16, { align: "right" });
  doc.text(
    `STATUS: ${isCod && order.payment_status !== "Paid" ? "CASH ON DELIVERY" : order.payment_status.toUpperCase()}`,
    192,
    23,
    { align: "right" }
  );

  // Customer & Order Meta
  let y = 46;
  doc.setTextColor(33, 28, 36);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("BILLED & SHIPPED TO", 18, y);
  doc.text("PAYMENT DETAILS", 120, y);

  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(order.customer_name, 18, y);
  doc.text(`Order Date: ${new Date(order.created_at).toLocaleString("en-IN")}`, 120, y);

  y += 5;
  doc.text(`${order.shipping_house}, ${order.shipping_street}`, 18, y);
  doc.text(
    `Payment ID: ${isCod ? "Cash on Delivery" : order.payment?.razorpay_payment_id ?? "Pending"}`,
    120,
    y
  );

  y += 5;
  doc.text(`${order.shipping_area}, ${order.shipping_city}`, 18, y);
  doc.text(
    `Method: ${isCod ? "Cash on Delivery (COD)" : order.payment?.method ?? "Razorpay"}`,
    120,
    y
  );

  y += 5;
  doc.text(`${order.shipping_state} - ${order.shipping_pin_code}`, 18, y);
  doc.text(`Mobile: ${order.customer_mobile}`, 120, y);

  y += 5;
  doc.text(`Email: ${order.customer_email}`, 18, y);

  // Divider line
  y += 10;
  doc.setDrawColor(197, 164, 109);
  doc.setLineWidth(0.4);
  doc.line(18, y, 192, y);

  // Table header
  y += 8;
  doc.setFillColor(245, 235, 221);
  doc.rect(18, y - 5, 174, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(53, 19, 79);
  doc.text("FRAGRANCE", 21, y);
  doc.text("VOLUME", 102, y);
  doc.text("QTY", 128, y);
  doc.text("UNIT PRICE", 145, y);
  doc.text("TOTAL", 189, y, { align: "right" });

  y += 8;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(33, 28, 36);

  for (const item of order.items ?? []) {
    doc.text(item.product_name.slice(0, 42), 21, y);
    doc.text(item.volume_label, 102, y);
    doc.text(String(item.quantity), 128, y);
    doc.text(`INR ${Number(item.unit_price_inr).toLocaleString("en-IN")}`, 145, y);
    doc.text(`INR ${Number(item.line_total_inr).toLocaleString("en-IN")}`, 189, y, { align: "right" });
    y += 7;
  }

  y += 4;
  doc.line(18, y, 192, y);

  // Totals
  y += 8;
  doc.setFontSize(9.5);
  doc.text("Subtotal", 132, y);
  doc.text(`INR ${Number(order.subtotal_inr).toLocaleString("en-IN")}`, 189, y, { align: "right" });

  y += 6;
  doc.text("Delivery Charges", 132, y);
  doc.text(
    Number(order.delivery_fee_inr) === 0
      ? "Complimentary"
      : `INR ${Number(order.delivery_fee_inr).toLocaleString("en-IN")}`,
    189,
    y,
    { align: "right" }
  );

  if (Number(order.discount_amount_inr) > 0) {
    y += 6;
    doc.text(`Discount (${order.discount_code ?? "Applied"})`, 132, y);
    doc.text(`- INR ${Number(order.discount_amount_inr).toLocaleString("en-IN")}`, 189, y, {
      align: "right",
    });
  }

  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(53, 19, 79);
  doc.text("FINAL TOTAL PAID", 132, y);
  doc.text(`INR ${Number(order.total_amount_inr).toLocaleString("en-IN")}`, 189, y, {
    align: "right",
  });

  // Footer
  doc.setDrawColor(197, 164, 109);
  doc.line(18, 266, 192, 266);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(90, 82, 95);
  doc.text(
    `${store.store_name} | ${store.business_address}, ${store.city}, ${store.state} ${store.pin_code}`,
    18,
    272
  );
  doc.text(`Contact: ${store.contact_mobile} | ${store.contact_email}`, 18, 277);

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
