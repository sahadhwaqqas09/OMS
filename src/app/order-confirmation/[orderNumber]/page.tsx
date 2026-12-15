"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import type { Order } from "@/lib/types";

export default function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = use(params);
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Authorization token missing. Please use My Orders to look up your order.");
      setLoading(false);
      return;
    }

    fetch(`/api/orders/${encodeURIComponent(orderNumber)}?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then(async (r) => {
        const d = (await r.json()) as {
          order?: Order;
          error?: string;
        };
        if (!r.ok || !d.order) {
          throw new Error(d.error || "Unable to load order confirmation.");
        }
        setOrder(d.order);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load confirmation.");
      })
      .finally(() => setLoading(false));
  }, [orderNumber, token]);

  const pdfUrl = `/api/orders/${encodeURIComponent(orderNumber)}/receipt.pdf?token=${encodeURIComponent(token)}&record=1`;

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-8 lg:py-16">
        {loading ? (
          <div className="py-20 text-center text-sm text-[#5C5363]">
            Verifying your order confirmation...
          </div>
        ) : error || !order ? (
          <div className="border border-[#8A2C2C] bg-[#FFFDF8] p-10 text-center">
            <h1 className="font-serif-editorial text-3xl text-[#21102F]">
              Order Access Restricted
            </h1>
            <p className="mt-3 text-sm text-[#5C5363]">{error}</p>
            <Link
              href="/orders"
              className="mt-6 inline-block border border-[#35134F] bg-[#35134F] px-7 py-3 text-xs uppercase tracking-[0.2em] text-[#FFFDF8]"
            >
              Track My Order
            </Link>
          </div>
        ) : (
          <div className="space-y-10">
            {/* Payment Successful / Order Confirmed Header */}
            <section className="border border-[#C5A46D] bg-[#35134F] p-8 text-[#F5EBDD] sm:p-10">
              <p className="text-[11px] uppercase tracking-[0.32em] text-[#C5A46D]">
                ONE MAN SHOW PERFUMES
              </p>
              <h1 className="mt-2 font-serif-editorial text-4xl font-medium text-[#FFFDF8] sm:text-5xl">
                {order.payment?.gateway === "cod" || order.payment?.method === "cod"
                  ? "Order Confirmed (Cash on Delivery)"
                  : order.payment_status === "Paid"
                    ? "Payment Successful"
                    : `Order Status: ${order.payment_status}`}
              </h1>
              <p className="mt-3 max-w-2xl text-sm text-[#F5EBDD]/85">
                Thank you, {order.customer_name}.{" "}
                {order.payment?.gateway === "cod" || order.payment?.method === "cod"
                  ? `Your Cash on Delivery order has been confirmed. Please keep ₹${Number(order.total_amount_inr).toLocaleString("en-IN")} ready upon delivery.`
                  : "Your order has been verified and permanently recorded."}
              </p>

              <div className="mt-8 grid grid-cols-1 gap-4 border-t border-[#C5A46D]/35 pt-6 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">Order ID</p>
                  <p className="mt-1 font-semibold text-[#FFFDF8]">{order.order_number}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                    Payment Reference
                  </p>
                  <p className="mt-1 font-semibold text-[#FFFDF8] break-all">
                    {order.payment?.gateway === "cod" || order.payment?.method === "cod"
                      ? "Cash on Delivery"
                      : order.payment?.razorpay_payment_id ?? "Pending"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                    Payment Status
                  </p>
                  <p className="mt-1 font-semibold text-[#FFFDF8]">
                    {order.payment?.gateway === "cod" || order.payment?.method === "cod"
                      ? order.payment_status === "Paid"
                        ? "Paid (COD Collected)"
                        : "Cash on Delivery (Pay on Delivery)"
                      : order.payment_status}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                    Order Date &amp; Time
                  </p>
                  <p className="mt-1 text-[#FFFDF8]">
                    {new Date(order.created_at).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            </section>

            {/* Download Official PDF Receipt */}
            <section className="border border-[#C5A46D] bg-[#F5EBDD]/65 p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.26em] text-[#35134F]">
                    Official Order Receipt
                  </p>
                  <h2 className="mt-2 font-serif-editorial text-3xl text-[#21102F]">
                    Download Your Purchase Receipt
                  </h2>
                  <p className="mt-2 text-xs text-[#5C5363]">
                    Save an official PDF copy of your order summary, selected perfume volumes, and
                    payment reference.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:items-end">
                  <a
                    href={pdfUrl}
                    onClick={() => setDownloaded(true)}
                    className="border border-[#35134F] bg-[#35134F] px-8 py-4 text-center text-xs font-semibold uppercase tracking-[0.22em] text-[#FFFDF8] transition-colors hover:bg-[#21102F]"
                  >
                    Download Receipt (PDF)
                  </a>
                  {downloaded && (
                    <span className="text-[11px] text-[#35134F]">
                      Receipt download initiated.
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#C5A46D]/40 pt-4 text-xs">
                <Link
                  href="/shop"
                  className="uppercase tracking-[0.18em] text-[#5C5363] hover:text-[#21102F]"
                >
                  Continue Shopping
                </Link>
                <Link
                  href="/orders"
                  className="font-semibold uppercase tracking-[0.2em] text-[#35134F] underline"
                >
                  Track This Order
                </Link>
              </div>
            </section>

            {/* Full Order Details & Address */}
            <section className="grid grid-cols-1 gap-8 md:grid-cols-12">
              <div className="border border-[#C5A46D]/45 bg-[#FFFDF8] p-6 md:col-span-7">
                <h2 className="border-b border-[#C5A46D]/35 pb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#35134F]">
                  Purchased Fragrances
                </h2>
                <table className="mt-4 w-full text-left text-xs">
                  <thead className="border-b border-[#C5A46D]/30 text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
                    <tr>
                      <th className="py-2">Perfume</th>
                      <th className="py-2">Volume</th>
                      <th className="py-2">Qty</th>
                      <th className="py-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#C5A46D]/25">
                    {(order.items ?? []).map((item) => (
                      <tr key={item.id}>
                        <td className="py-3">
                          <p className="font-serif-editorial text-lg text-[#21102F]">
                            {item.product_name}
                          </p>
                          <p className="text-[11px] text-[#5C5363]">
                            ₹{Number(item.unit_price_inr).toLocaleString("en-IN")} each
                          </p>
                        </td>
                        <td className="py-3">{item.volume_label}</td>
                        <td className="py-3">{item.quantity}</td>
                        <td className="py-3 text-right font-semibold">
                          ₹{Number(item.line_total_inr).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <dl className="mt-4 space-y-2 border-t border-[#C5A46D]/40 pt-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[#5C5363]">Subtotal</dt>
                    <dd>₹{Number(order.subtotal_inr).toLocaleString("en-IN")}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5C5363]">Delivery Charges</dt>
                    <dd>
                      {Number(order.delivery_fee_inr) === 0
                        ? "Complimentary"
                        : `₹${Number(order.delivery_fee_inr).toLocaleString("en-IN")}`}
                    </dd>
                  </div>
                  {Number(order.discount_amount_inr) > 0 && (
                    <div className="flex justify-between text-[#35134F]">
                      <dt>Discount ({order.discount_code})</dt>
                      <dd>− ₹{Number(order.discount_amount_inr).toLocaleString("en-IN")}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#C5A46D] pt-3 font-semibold text-[#21102F]">
                    <dt>Final Total</dt>
                    <dd className="font-serif-editorial text-2xl">
                      ₹{Number(order.total_amount_inr).toLocaleString("en-IN")}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="border border-[#C5A46D]/45 bg-[#FFFDF8] p-6 md:col-span-5">
                <h2 className="border-b border-[#C5A46D]/35 pb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#35134F]">
                  Delivery Address
                </h2>
                <div className="mt-4 space-y-1.5 text-sm leading-relaxed text-[#211C24]">
                  <p className="font-semibold text-[#21102F]">{order.customer_name}</p>
                  <p>
                    {order.shipping_house}, {order.shipping_street}
                  </p>
                  <p>
                    {order.shipping_area}, {order.shipping_city}
                  </p>
                  <p>
                    {order.shipping_state} — {order.shipping_pin_code}
                  </p>
                  {order.shipping_landmark && (
                    <p className="text-xs text-[#5C5363]">Landmark: {order.shipping_landmark}</p>
                  )}
                  <p className="pt-2 text-xs text-[#5C5363]">
                    Mobile: {order.customer_mobile}
                    <br />
                    Email: {order.customer_email}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
