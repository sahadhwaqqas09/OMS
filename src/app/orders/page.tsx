"use client";

import React, { useState } from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import type { Order } from "@/lib/types";

const TIMELINE_STEPS = [
  "Order Placed",
  "Payment Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered",
] as const;

function getCompletedStepIndex(order: Order): number {
  const isCod = order.payment?.gateway === "cod" || order.payment?.method === "cod";
  if (order.delivery_status === "Delivered") return 6;
  if (order.delivery_status === "Out for Delivery") return 5;
  if (order.delivery_status === "Shipped") return 4;
  if (order.delivery_status === "Packed") return 3;
  if (order.delivery_status === "Processing") return 2;
  if (order.payment_status === "Paid" || isCod) return 1;
  return 0;
}

export default function TrackOrdersPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [accessToken, setAccessToken] = useState<string>("");

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: orderNumber.trim(), contact: contact.trim() }),
      });
      const data = (await res.json()) as {
        order?: Order;
        accessToken?: string;
        error?: string;
      };
      if (!res.ok || !data.order) {
        setOrder(null);
        setError(data.error || "Order not found.");
      } else {
        setOrder(data.order);
        setAccessToken(data.accessToken || "");
      }
    } catch {
      setError("Network error looking up your order.");
    } finally {
      setLoading(false);
    }
  };

  const completedIndex = order ? getCompletedStepIndex(order) : -1;

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-8 lg:py-16">
        <div className="border-b border-[#C5A46D]/40 pb-6">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
            Client Concierge — ONE MAN SHOW PERFUMES
          </p>
          <h1 className="mt-2 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
            My Orders &amp; Delivery Tracking
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-[#5C5363]">
            Verify your Order ID along with the email address or mobile number used at checkout to
            inspect live payment status, Delhivery tracking, and receipt history.
          </p>
        </div>

        <form
          onSubmit={handleLookup}
          className="mt-8 grid grid-cols-1 gap-4 border border-[#C5A46D]/60 bg-[#F5EBDD]/55 p-6 sm:grid-cols-12"
        >
          <div className="sm:col-span-5">
            <label className="block text-[10px] uppercase tracking-[0.22em] text-[#35134F]">
              Order ID *
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. OMS-2026-123456"
              className="mt-1.5 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3.5 py-3 text-sm focus:border-[#35134F] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-5">
            <label className="block text-[10px] uppercase tracking-[0.22em] text-[#35134F]">
              Order Email or Mobile Number *
            </label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="you@domain.com or 10-digit mobile"
              className="mt-1.5 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3.5 py-3 text-sm focus:border-[#35134F] focus:outline-none"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="h-[46px] w-full border border-[#35134F] bg-[#35134F] text-xs font-semibold uppercase tracking-[0.2em] text-[#FFFDF8] hover:bg-[#21102F] disabled:opacity-50"
            >
              {loading ? "..." : "Track"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-6 border border-[#8A2C2C] bg-[#FFFDF8] p-4 text-xs text-[#8A2C2C]">
            {error}
          </div>
        )}

        {order && (
          <div className="mt-10 space-y-8">
            {/* Header Summary */}
            <div className="border border-[#C5A46D] bg-[#FFFDF8] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#C5A46D]/35 pb-5">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#C5A46D]">
                    Order Reference
                  </p>
                  <h2 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">
                    {order.order_number}
                  </h2>
                  <p className="mt-1 text-xs text-[#5C5363]">
                    Placed on {new Date(order.created_at).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <span className="border border-[#35134F] px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#35134F]">
                    Payment:{" "}
                    {order.payment?.gateway === "cod" || order.payment?.method === "cod"
                      ? order.payment_status === "Paid"
                        ? "Paid (COD)"
                        : "Cash on Delivery"
                      : order.payment_status}
                  </span>
                  <span className="border border-[#C5A46D] bg-[#F5EBDD] px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#21102F]">
                    Delivery: {order.delivery_status}
                  </span>
                  {accessToken && (
                    <a
                      href={`/api/orders/${encodeURIComponent(order.order_number)}/receipt.pdf?token=${encodeURIComponent(accessToken)}`}
                      className="border border-[#35134F] bg-[#35134F] px-4 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#FFFDF8]"
                    >
                      PDF Receipt
                    </a>
                  )}
                </div>
              </div>

              {/* Delivery Progress Timeline */}
              {order.delivery_status === "Cancelled" ? (
                <div className="mt-6 border border-[#8A2C2C] bg-[#FFFDF8] p-4 text-xs text-[#8A2C2C]">
                  This order has been cancelled.
                </div>
              ) : (
                <div className="mt-8">
                  <p className="text-[10px] uppercase tracking-[0.24em] text-[#5C5363]">
                    Delivery Progress Timeline
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-7">
                    {TIMELINE_STEPS.map((step, idx) => {
                      const isCod =
                        order.payment?.gateway === "cod" || order.payment?.method === "cod";
                      const label = idx === 1 && isCod ? "COD Confirmed" : step;
                      const reached = idx <= completedIndex;
                      return (
                        <div
                          key={step}
                          className={`border p-3 text-center ${
                            reached
                              ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                              : "border-[#C5A46D]/40 bg-[#FFFDF8] text-[#5C5363]"
                          }`}
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-wider">
                            0{idx + 1}
                          </p>
                          <p className="mt-1 text-[11px] leading-tight">{label}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Delhivery Tracking Information */}
              <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#C5A46D]/35 pt-6 sm:grid-cols-3 text-xs">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                    Shipping Partner
                  </p>
                  <p className="mt-1 font-semibold text-[#21102F]">
                    {order.shipment?.courier_partner ?? "DELHIVERY"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                    AWB / Tracking Number
                  </p>
                  <p className="mt-1 font-semibold text-[#21102F]">
                    {order.shipment?.awb_number ?? "Awaiting dispatch"}
                  </p>
                  {order.shipment?.tracking_url && (
                    <a
                      href={order.shipment.tracking_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-[#35134F] underline"
                    >
                      Track on Delhivery
                    </a>
                  )}
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                    Estimated Delivery
                  </p>
                  <p className="mt-1 font-semibold text-[#21102F]">
                    {order.shipment?.estimated_delivery ?? "Available upon dispatch"}
                  </p>
                </div>
              </div>
            </div>

            {/* Products & Delivery Address */}
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
              <div className="border border-[#C5A46D]/45 bg-[#FFFDF8] p-6 md:col-span-7">
                <h3 className="border-b border-[#C5A46D]/30 pb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#35134F]">
                  Items in Order
                </h3>
                <ul className="divide-y divide-[#C5A46D]/25 text-xs">
                  {(order.items ?? []).map((item) => (
                    <li key={item.id} className="flex justify-between py-3">
                      <div>
                        <p className="font-serif-editorial text-lg text-[#21102F]">
                          {item.product_name}
                        </p>
                        <p className="text-[#5C5363]">
                          {item.volume_label} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold text-[#21102F]">
                        ₹{Number(item.line_total_inr).toLocaleString("en-IN")}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex justify-between border-t border-[#C5A46D] pt-3 text-sm font-semibold text-[#21102F]">
                  <span>Total Paid</span>
                  <span>₹{Number(order.total_amount_inr).toLocaleString("en-IN")}</span>
                </div>
              </div>

              <div className="border border-[#C5A46D]/45 bg-[#FFFDF8] p-6 md:col-span-5">
                <h3 className="border-b border-[#C5A46D]/30 pb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#35134F]">
                  Delivery Address
                </h3>
                <div className="mt-3 space-y-1 text-xs leading-relaxed text-[#211C24]">
                  <p className="font-semibold">{order.customer_name}</p>
                  <p>
                    {order.shipping_house}, {order.shipping_street}
                  </p>
                  <p>
                    {order.shipping_area}, {order.shipping_city}
                  </p>
                  <p>
                    {order.shipping_state} — {order.shipping_pin_code}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
