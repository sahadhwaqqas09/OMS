"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { DeliveryStatus, Order, OrderStatus } from "@/lib/types";

type StageFilter = "all" | "placed" | "dispatched" | "delivered" | "cancelled";

function classifyStage(
  deliveryStatus: DeliveryStatus
): "placed" | "dispatched" | "delivered" | "cancelled" {
  if (deliveryStatus === "Delivered") return "delivered";
  if (deliveryStatus === "Cancelled") return "cancelled";
  if (deliveryStatus === "Shipped" || deliveryStatus === "Out for Delivery") return "dispatched";
  return "placed";
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [stageTab, setStageTab] = useState<StageFilter>("all");
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("All");
  const [dateFrom, setDateFrom] = useState("");

  // Clear by date controls
  const [clearFrom, setClearFrom] = useState("");
  const [clearTo, setClearTo] = useState("");
  const [confirmClearDate, setConfirmClearDate] = useState(false);

  // Individual order clear confirmation
  const [confirmClearOrder, setConfirmClearOrder] = useState<Order | null>(null);

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (paymentStatus !== "All") params.set("paymentStatus", paymentStatus);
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

  const counts = useMemo(() => {
    let placed = 0;
    let dispatched = 0;
    let delivered = 0;
    let cancelled = 0;
    for (const o of orders) {
      const st = classifyStage(o.delivery_status);
      if (st === "placed") placed += 1;
      else if (st === "dispatched") dispatched += 1;
      else if (st === "delivered") delivered += 1;
      else if (st === "cancelled") cancelled += 1;
    }
    return { all: orders.length, placed, dispatched, delivered, cancelled };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (stageTab === "all") return orders;
    return orders.filter((o) => classifyStage(o.delivery_status) === stageTab);
  }, [orders, stageTab]);

  const setQuickStage = async (
    order: Order,
    stage: "placed" | "dispatched" | "delivered" | "cancelled"
  ) => {
    setUpdatingId(order.id);
    setNotice(null);

    const payload: { delivery_status: DeliveryStatus; order_status: OrderStatus } =
      stage === "placed"
        ? { delivery_status: "Order Placed", order_status: "Processing" }
        : stage === "dispatched"
          ? { delivery_status: "Shipped", order_status: "Shipped" }
          : stage === "delivered"
            ? { delivery_status: "Delivered", order_status: "Delivered" }
            : { delivery_status: "Cancelled", order_status: "Cancelled" };

    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const d = (await res.json()) as { order: Order };
        setOrders((prev) => prev.map((item) => (item.id === order.id ? d.order : item)));
        const label =
          stage === "placed"
            ? "Order Placed"
            : stage === "dispatched"
              ? "Dispatched"
              : stage === "delivered"
                ? "Delivered"
                : "Cancelled";
        setNotice({ type: "ok", text: `Order ${order.order_number} marked as ${label}.` });
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleClearIndividual = async (order: Order) => {
    setNotice(null);
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
      method: "DELETE",
    });
    setConfirmClearOrder(null);
    if (res.ok) {
      setOrders((prev) => prev.filter((item) => item.id !== order.id));
      setNotice({ type: "ok", text: `Cleared order ${order.order_number}.` });
    } else {
      setNotice({ type: "err", text: "Could not clear order." });
    }
  };

  const handleClearByDate = async () => {
    setNotice(null);
    setConfirmClearDate(false);
    const res = await fetch("/api/admin/orders/clear-by-date", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dateFrom: clearFrom || undefined,
        dateTo: clearTo || undefined,
      }),
    });
    const d = (await res.json()) as { deletedCount?: number; error?: string };
    if (!res.ok) {
      setNotice({ type: "err", text: d.error || "Could not clear orders by date." });
    } else {
      setNotice({
        type: "ok",
        text: `Cleared ${d.deletedCount ?? 0} order(s) for the selected date range.`,
      });
      setClearFrom("");
      setClearTo("");
      await loadOrders();
    }
  };

  const exportUrl = `/api/admin/orders/export?search=${encodeURIComponent(search)}&paymentStatus=${encodeURIComponent(paymentStatus)}`;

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

      {/* Classification Tabs: Order Placed / Dispatched / Delivered / Cancelled */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { key: "all" as const, label: "All Orders", count: counts.all },
          { key: "placed" as const, label: "Order Placed", count: counts.placed },
          { key: "dispatched" as const, label: "Dispatched", count: counts.dispatched },
          { key: "delivered" as const, label: "Delivered", count: counts.delivered },
          { key: "cancelled" as const, label: "Cancelled", count: counts.cancelled },
        ].map((tab) => {
          const active = stageTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStageTab(tab.key)}
              className={`flex items-center justify-between border px-3.5 py-3 text-left transition-colors ${
                active
                  ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                  : "border-[#C5A46D]/60 bg-[#FFFDF8] text-[#21102F] hover:border-[#35134F]"
              }`}
            >
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">
                {tab.label}
              </span>
              <span
                className={`px-2 py-0.5 text-xs font-semibold ${
                  active ? "bg-[#C5A46D] text-[#21102F]" : "bg-[#F5EBDD] text-[#35134F]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Clear by Date Controls */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadOrders();
          }}
          className="grid grid-cols-1 gap-3 border border-[#C5A46D]/50 bg-[#F5EBDD]/50 p-4 sm:grid-cols-4 lg:col-span-7"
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
            <option value="All">All Payments</option>
            <option value="Payment Pending">Pending / COD</option>
            <option value="Paid">Paid</option>
            <option value="Failed">Failed</option>
            <option value="Refunded">Refunded</option>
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
              className="border border-[#35134F] bg-[#35134F] px-3 py-2 text-xs uppercase tracking-wider text-[#FFFDF8]"
            >
              Filter
            </button>
          </div>
        </form>

        {/* Clear Orders by Date */}
        <div className="border border-[#8A2C2C]/45 bg-[#FFFDF8] p-4 lg:col-span-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8A2C2C]">
            Clear Orders by Date
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <input
              type="date"
              aria-label="Clear from date"
              value={clearFrom}
              onChange={(e) => setClearFrom(e.target.value)}
              className="border border-[#C5A46D] px-2 py-2 text-xs"
            />
            <input
              type="date"
              aria-label="Clear to date"
              value={clearTo}
              onChange={(e) => setClearTo(e.target.value)}
              className="border border-[#C5A46D] px-2 py-2 text-xs"
            />
            <button
              type="button"
              disabled={!clearFrom && !clearTo}
              onClick={() => setConfirmClearDate(true)}
              className="col-span-2 sm:col-span-1 border border-[#8A2C2C] bg-[#8A2C2C] px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#FFFDF8] disabled:opacity-45"
            >
              Clear by Date
            </button>
          </div>
        </div>
      </div>

      {confirmClearDate && (
        <div className="border border-[#8A2C2C] bg-[#FFFDF8] p-4 text-xs">
          <p className="font-semibold text-[#8A2C2C]">
            Confirm Clear by Date: Permanently delete all orders
            {clearFrom ? ` from ${clearFrom}` : ""}
            {clearTo ? ` through ${clearTo}` : ""}?
          </p>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={handleClearByDate}
              className="border border-[#8A2C2C] bg-[#8A2C2C] px-4 py-1.5 text-[10px] uppercase text-[#FFFDF8]"
            >
              Confirm Clear Orders
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearDate(false)}
              className="border border-[#35134F] px-4 py-1.5 text-[10px] uppercase text-[#35134F]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {confirmClearOrder && (
        <div className="border border-[#8A2C2C] bg-[#FFFDF8] p-4 text-xs">
          <p className="font-semibold text-[#8A2C2C]">
            Confirm Clear Order: Permanently delete order {confirmClearOrder.order_number} (
            {confirmClearOrder.customer_name})?
          </p>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={() => handleClearIndividual(confirmClearOrder)}
              className="border border-[#8A2C2C] bg-[#8A2C2C] px-4 py-1.5 text-[10px] uppercase text-[#FFFDF8]"
            >
              Confirm Clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearOrder(null)}
              className="border border-[#35134F] px-4 py-1.5 text-[10px] uppercase text-[#35134F]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div
          className={`border px-4 py-3 text-xs ${
            notice.type === "ok"
              ? "border-[#35134F] bg-[#F5EBDD] text-[#21102F]"
              : "border-[#8A2C2C] bg-[#FFFDF8] text-[#8A2C2C]"
          }`}
        >
          {notice.text}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-[#5C5363]">Loading orders...</p>
      ) : visibleOrders.length === 0 ? (
        <div className="border border-[#C5A46D]/40 bg-[#FFFDF8] p-10 text-center text-xs text-[#5C5363]">
          No customer orders in this category yet.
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
                <th className="px-3 py-3">Stage (One-Click Select)</th>
                <th className="px-3 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A46D]/25">
              {visibleOrders.map((o) => {
                const currentStage = classifyStage(o.delivery_status);
                const busy = updatingId === o.id;
                const isCod = o.payment?.gateway === "cod" || o.payment?.method === "cod";

                return (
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
                      <p className="text-[11px] text-[#5C5363]">{o.shipping_city}</p>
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
                        {isCod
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
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setQuickStage(o, "placed")}
                          className={`border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                            currentStage === "placed"
                              ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                              : "border-[#C5A46D] bg-[#FFFDF8] text-[#21102F] hover:border-[#35134F]"
                          }`}
                        >
                          Order Placed
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setQuickStage(o, "dispatched")}
                          className={`border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                            currentStage === "dispatched"
                              ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                              : "border-[#C5A46D] bg-[#FFFDF8] text-[#21102F] hover:border-[#35134F]"
                          }`}
                        >
                          Dispatched
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setQuickStage(o, "delivered")}
                          className={`border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                            currentStage === "delivered"
                              ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                              : "border-[#C5A46D] bg-[#FFFDF8] text-[#21102F] hover:border-[#35134F]"
                          }`}
                        >
                          Delivered
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setQuickStage(o, "cancelled")}
                          className={`border px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                            currentStage === "cancelled"
                              ? "border-[#8A2C2C] bg-[#8A2C2C] text-[#FFFDF8]"
                              : "border-[#8A2C2C]/60 bg-[#FFFDF8] text-[#8A2C2C] hover:border-[#8A2C2C]"
                          }`}
                        >
                          Cancelled
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="flex justify-end gap-1.5">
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
                        <button
                          type="button"
                          onClick={() => setConfirmClearOrder(o)}
                          className="border border-[#8A2C2C] px-2.5 py-1 text-[10px] uppercase text-[#8A2C2C] hover:bg-[#8A2C2C] hover:text-[#FFFDF8]"
                        >
                          Clear
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
