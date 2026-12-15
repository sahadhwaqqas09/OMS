"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { Order } from "@/lib/types";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("All");
  const [deliveryStatus, setDeliveryStatus] = useState("All");
  const [dateFrom, setDateFrom] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (paymentStatus !== "All") params.set("paymentStatus", paymentStatus);
    if (deliveryStatus !== "All") params.set("deliveryStatus", deliveryStatus);
    if (dateFrom) params.set("dateFrom", dateFrom);

    try {
      const res = await fetch(`/api/admin/orders?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const d = (await res.json()) as { orders: Order[] };
        setOrders(d.orders);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const exportUrl = `/api/admin/orders/export?search=${encodeURIComponent(search)}&paymentStatus=${encodeURIComponent(paymentStatus)}&deliveryStatus=${encodeURIComponent(deliveryStatus)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C5A46D]/40 pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
            Dedicated Order Ledger
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">Orders</h1>
        </div>
        <a
          href={exportUrl}
          className="border border-[#35134F] bg-[#35134F] px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#FFFDF8]"
        >
          Export CSV
        </a>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadOrders();
        }}
        className="grid grid-cols-1 gap-3 border border-[#C5A46D]/50 bg-[#F5EBDD]/50 p-4 sm:grid-cols-5"
      >
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Order ID, customer name, or phone..."
          className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs sm:col-span-2"
        />
        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
        >
          <option value="All">All Payment Statuses</option>
          <option value="Payment Pending">Payment Pending</option>
          <option value="Paid">Paid</option>
          <option value="Failed">Failed</option>
          <option value="Refunded">Refunded</option>
        </select>
        <select
          value={deliveryStatus}
          onChange={(e) => setDeliveryStatus(e.target.value)}
          className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
        >
          <option value="All">All Delivery Statuses</option>
          <option value="Order Placed">Order Placed</option>
          <option value="Processing">Processing</option>
          <option value="Packed">Packed</option>
          <option value="Shipped">Shipped</option>
          <option value="Out for Delivery">Out for Delivery</option>
          <option value="Delivered">Delivered</option>
          <option value="Cancelled">Cancelled</option>
        </select>
        <div className="flex gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full border border-[#C5A46D] bg-[#FFFDF8] px-2 py-2 text-xs"
          />
          <button
            type="submit"
            className="border border-[#35134F] bg-[#35134F] px-4 py-2 text-xs uppercase tracking-wider text-[#FFFDF8]"
          >
            Filter
          </button>
        </div>
      </form>

      {loading ? (
        <p className="text-xs text-[#5C5363]">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="border border-[#C5A46D]/40 bg-[#FFFDF8] p-10 text-center text-xs text-[#5C5363]">
          No customer orders found matching the selected filters.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#C5A46D]/50 bg-[#FFFDF8]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.18em]">
              <tr>
                <th className="px-3 py-3">Order ID &amp; Date</th>
                <th className="px-3 py-3">Customer</th>
                <th className="px-3 py-3">Products &amp; Volumes</th>
                <th className="px-3 py-3">Total</th>
                <th className="px-3 py-3">Payment</th>
                <th className="px-3 py-3">Receipt</th>
                <th className="px-3 py-3">Shipping / AWB</th>
                <th className="px-3 py-3">Delivery</th>
                <th className="px-3 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A46D]/25">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-[#35134F]">{o.order_number}</p>
                    <p className="text-[11px] text-[#5C5363]">
                      {new Date(o.created_at).toLocaleDateString("en-IN")}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-medium">{o.customer_name}</p>
                    <p className="text-[11px] text-[#5C5363]">{o.customer_mobile}</p>
                    <p className="text-[11px] text-[#5C5363]">{o.customer_email}</p>
                  </td>
                  <td className="px-3 py-3">
                    {(o.items ?? []).map((it) => (
                      <div key={it.id} className="text-[11px]">
                        {it.product_name} ({it.volume_label}) × {it.quantity}
                      </div>
                    ))}
                  </td>
                  <td className="px-3 py-3 font-semibold">
                    ₹{Number(o.total_amount_inr).toLocaleString("en-IN")}
                  </td>
                  <td className="px-3 py-3">
                    <span className="font-medium">
                      {o.payment?.gateway === "cod" || o.payment?.method === "cod"
                        ? o.payment_status === "Paid"
                          ? "Paid (COD)"
                          : "COD (Pay on Delivery)"
                        : o.payment_status}
                    </span>
                    {o.payment?.razorpay_payment_id && (
                      <p className="text-[10px] text-[#5C5363]">{o.payment.razorpay_payment_id}</p>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <p>{o.receipt_preference || "—"}</p>
                    <p className="text-[10px] text-[#5C5363]">{o.receipt_delivery_status}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p>{o.shipment?.courier_partner ?? "DELHIVERY"}</p>
                    <p className="text-[10px] text-[#5C5363]">
                      {o.shipment?.awb_number || "Not created"}
                    </p>
                  </td>
                  <td className="px-3 py-3">{o.delivery_status}</td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="border border-[#35134F] px-2.5 py-1 text-[10px] uppercase text-[#35134F]"
                      >
                        Details
                      </Link>
                      <a
                        href={`/api/orders/${encodeURIComponent(o.order_number)}/receipt.pdf`}
                        className="border border-[#C5A46D] px-2.5 py-1 text-[10px] uppercase"
                      >
                        PDF
                      </a>
                    </div>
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
