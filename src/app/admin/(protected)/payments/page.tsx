"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { Order } from "@/lib/types";

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/orders", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { orders?: Order[] } | null) => {
        if (d?.orders) setOrders(d.orders);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
          Razorpay Gateway Ledger
        </p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">Payments</h1>
      </div>

      {loading ? (
        <p className="text-xs text-[#5C5363]">Loading payment records...</p>
      ) : orders.length === 0 ? (
        <div className="border border-[#C5A46D]/40 bg-[#FFFDF8] p-10 text-center text-xs text-[#5C5363]">
          No payment transactions recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#C5A46D]/50 bg-[#FFFDF8]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.18em]">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Razorpay Order ID</th>
                <th className="px-4 py-3">Razorpay Payment ID</th>
                <th className="px-4 py-3">Gateway Status</th>
                <th className="px-4 py-3">Verified At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A46D]/25">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-semibold text-[#35134F]">
                    <Link href={`/admin/orders/${o.id}`} className="hover:underline">
                      {o.order_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{o.customer_name}</td>
                  <td className="px-4 py-3 font-semibold">
                    ₹{Number(o.total_amount_inr).toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-[#5C5363]">
                    {o.payment?.gateway === "cod" || o.payment?.method === "cod"
                      ? "Cash on Delivery"
                      : o.payment?.razorpay_order_id ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-[#5C5363]">
                    {o.payment?.gateway === "cod" || o.payment?.method === "cod"
                      ? "COD"
                      : o.payment?.razorpay_payment_id ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    {o.payment?.gateway === "cod" || o.payment?.method === "cod"
                      ? o.payment_status === "Paid"
                        ? "COD Collected"
                        : "COD Pending"
                      : o.payment?.status ?? o.payment_status}
                  </td>
                  <td className="px-4 py-3 text-[#5C5363]">
                    {o.payment?.verified_at
                      ? new Date(o.payment.verified_at).toLocaleString("en-IN")
                      : "Pending"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
