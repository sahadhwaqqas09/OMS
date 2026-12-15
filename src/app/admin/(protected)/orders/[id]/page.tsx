"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import type { DeliveryStatus, Order, OrderStatus, PaymentStatus } from "@/lib/types";

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [order, setOrder] = useState<Order | null>(null);
  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryStatus>("Order Placed");
  const [orderStatus, setOrderStatus] = useState<OrderStatus>("Paid");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("Paid");
  const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch(`/api/admin/orders/${id}`, { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { order: Order };
      setOrder(d.order);
      setDeliveryStatus(d.order.delivery_status);
      setOrderStatus(d.order.order_status);
      setPaymentStatus(d.order.payment_status);
      setNotes(d.order.internal_notes || "");
    }
  };

  useEffect(() => {
    void load();
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        delivery_status: deliveryStatus,
        order_status: orderStatus,
        payment_status: paymentStatus,
        internal_notes: notes,
      }),
    });
    if (res.ok) {
      setMsg("Order status and internal notes updated.");
      await load();
    }
  };

  const handleQuickStage = async (stage: "placed" | "dispatched" | "delivered" | "cancelled") => {
    setMsg(null);
    const payload =
      stage === "placed"
        ? { delivery_status: "Order Placed" as DeliveryStatus, order_status: "Processing" as OrderStatus }
        : stage === "dispatched"
          ? { delivery_status: "Shipped" as DeliveryStatus, order_status: "Shipped" as OrderStatus }
          : stage === "delivered"
            ? { delivery_status: "Delivered" as DeliveryStatus, order_status: "Delivered" as OrderStatus }
            : { delivery_status: "Cancelled" as DeliveryStatus, order_status: "Cancelled" as OrderStatus };
    const res = await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setMsg("Order stage updated.");
      await load();
    }
  };

  if (!order) return <p className="py-10 text-xs text-[#5C5363]">Loading order details...</p>;

  const currentStage =
    order.delivery_status === "Delivered"
      ? "delivered"
      : order.delivery_status === "Cancelled"
        ? "cancelled"
        : order.delivery_status === "Shipped" || order.delivery_status === "Out for Delivery"
          ? "dispatched"
          : "placed";

  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C5A46D]/40 pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">Order Dossier</p>
          <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">
            {order.order_number}
          </h1>
        </div>
        <div className="flex gap-3">
          <a
            href={`/api/orders/${encodeURIComponent(order.order_number)}/receipt.pdf`}
            className="border border-[#35134F] bg-[#35134F] px-4 py-2 text-xs uppercase tracking-wider text-[#FFFDF8]"
          >
            Download / Print PDF Receipt
          </a>
          <Link href="/admin/orders" className="border border-[#C5A46D] px-4 py-2 text-xs uppercase">
            Back to Orders
          </Link>
        </div>
      </div>

      {/* One-Click Stage Selection */}
      <div className="border border-[#C5A46D] bg-[#F5EBDD]/60 p-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#35134F]">
          Quick Order Stage (One-Click)
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => handleQuickStage("placed")}
            className={`border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] ${
              currentStage === "placed"
                ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                : "border-[#C5A46D] bg-[#FFFDF8] text-[#21102F]"
            }`}
          >
            Order Placed
          </button>
          <button
            type="button"
            onClick={() => handleQuickStage("dispatched")}
            className={`border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] ${
              currentStage === "dispatched"
                ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                : "border-[#C5A46D] bg-[#FFFDF8] text-[#21102F]"
            }`}
          >
            Dispatched
          </button>
          <button
            type="button"
            onClick={() => handleQuickStage("delivered")}
            className={`border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] ${
              currentStage === "delivered"
                ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                : "border-[#C5A46D] bg-[#FFFDF8] text-[#21102F]"
            }`}
          >
            Delivered
          </button>
          <button
            type="button"
            onClick={() => handleQuickStage("cancelled")}
            className={`border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em] ${
              currentStage === "cancelled"
                ? "border-[#8A2C2C] bg-[#8A2C2C] text-[#FFFDF8]"
                : "border-[#8A2C2C]/60 bg-[#FFFDF8] text-[#8A2C2C]"
            }`}
          >
            Cancelled
          </button>
        </div>
      </div>

      {msg && <p className="border border-[#35134F] bg-[#F5EBDD] p-3 text-xs">{msg}</p>}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-5 text-xs space-y-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#35134F]">
            Customer &amp; Shipping Address
          </h2>
          <p className="font-semibold text-sm">{order.customer_name}</p>
          <p>Email: {order.customer_email}</p>
          <p>Mobile: {order.customer_mobile}</p>
          <p className="pt-2">
            {order.shipping_house}, {order.shipping_street}, {order.shipping_area},{" "}
            {order.shipping_city}, {order.shipping_state} — {order.shipping_pin_code}
          </p>
          {order.shipping_landmark && <p>Landmark: {order.shipping_landmark}</p>}
          {order.delivery_instructions && <p>Instructions: {order.delivery_instructions}</p>}
        </div>

        <div className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-5 text-xs space-y-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#35134F]">
            Payment &amp; Delhivery Reference
          </h2>
          <p>Payment Status: <strong>{order.payment_status}</strong></p>
          <p>Razorpay Order ID: {order.payment?.razorpay_order_id ?? "—"}</p>
          <p>Razorpay Payment ID: {order.payment?.razorpay_payment_id ?? "—"}</p>
          <p>Courier Partner: {order.shipment?.courier_partner ?? "DELHIVERY"}</p>
          <p>AWB Number: {order.shipment?.awb_number ?? "Not created"}</p>
          <p>
            Receipt Preference: {order.receipt_preference ?? "Pending"} (
            {order.receipt_delivery_status})
          </p>
        </div>
      </div>

      {/* Purchased Items */}
      <div className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-5 text-xs">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#35134F]">
          Items &amp; Volumes
        </h2>
        <table className="mt-3 w-full text-left">
          <thead className="border-b border-[#C5A46D]/30 text-[10px] uppercase">
            <tr>
              <th className="py-2">Perfume</th>
              <th className="py-2">Volume</th>
              <th className="py-2">SKU</th>
              <th className="py-2">Qty</th>
              <th className="py-2 text-right">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#C5A46D]/20">
            {(order.items ?? []).map((i) => (
              <tr key={i.id}>
                <td className="py-2 font-medium">{i.product_name}</td>
                <td className="py-2">{i.volume_label}</td>
                <td className="py-2">{i.sku}</td>
                <td className="py-2">{i.quantity}</td>
                <td className="py-2 text-right">
                  ₹{Number(i.line_total_inr).toLocaleString("en-IN")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Status Update & Internal Notes */}
      <form onSubmit={handleSave} className="space-y-4 border border-[#C5A46D]/50 bg-[#F5EBDD]/50 p-6 text-xs">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#35134F]">
          Update Order Status &amp; Notes
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-[10px] uppercase text-[#5C5363]">Payment Status</label>
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2"
            >
              <option value="Payment Pending">Payment Pending</option>
              <option value="Paid">Paid</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase text-[#5C5363]">Delivery Status</label>
            <select
              value={deliveryStatus}
              onChange={(e) => setDeliveryStatus(e.target.value as DeliveryStatus)}
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2"
            >
              <option value="Order Placed">Order Placed</option>
              <option value="Processing">Processing</option>
              <option value="Packed">Packed</option>
              <option value="Shipped">Shipped</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase text-[#5C5363]">Order Status</label>
            <select
              value={orderStatus}
              onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2"
            >
              <option value="Payment Pending">Payment Pending</option>
              <option value="Paid">Paid</option>
              <option value="Processing">Processing</option>
              <option value="Packed">Packed</option>
              <option value="Shipped">Shipped</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Internal Notes</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="border border-[#35134F] bg-[#35134F] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#FFFDF8]"
        >
          Save Order Updates
        </button>
      </form>
    </div>
  );
}
