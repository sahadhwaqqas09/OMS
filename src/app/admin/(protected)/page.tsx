"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { AuditLog, IntegrationStatus, Order } from "@/lib/types";

interface OverviewData {
  metrics: {
    totalRevenueInr: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    productsCount: number;
    lowStockCount: number;
  };
  lowStockItems: Array<{
    productId: string;
    productName: string;
    volumeLabel: string;
    sku: string;
    stockQuantity: number;
  }>;
  recentOrders: Order[];
  recentActivity: AuditLog[];
  integrations: IntegrationStatus;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: OverviewData | null) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-16 text-sm text-[#5C5363]">Loading dashboard metrics...</div>;
  }

  if (!data) {
    return (
      <div className="border border-[#8A2C2C] p-6 text-sm text-[#8A2C2C]">
        Unable to load overview metrics.
      </div>
    );
  }

  const m = data.metrics;
  const kpis = [
    { label: "Total Revenue", value: `₹${m.totalRevenueInr.toLocaleString("en-IN")}` },
    { label: "Total Orders", value: String(m.totalOrders) },
    { label: "Pending Orders", value: String(m.pendingOrders) },
    { label: "Completed Orders", value: String(m.completedOrders) },
    { label: "Products Listed", value: String(m.productsCount) },
    { label: "Low-Stock Volumes", value: String(m.lowStockCount) },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C5A46D]/40 pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
            Maison Telemetry
          </p>
          <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F] sm:text-4xl">
            Overview
          </h1>
        </div>
        <div className="flex gap-3">
          <Link
            href="/admin/products/new"
            className="border border-[#35134F] bg-[#35134F] px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#FFFDF8]"
          >
            Add Perfume
          </Link>
          <Link
            href="/admin/orders"
            className="border border-[#35134F] px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
          >
            View All Orders
          </Link>
        </div>
      </div>

      {/* Integration Mode Banner */}
      {!data.integrations.supabase.configured && (
        <div className="border border-[#C5A46D] bg-[#F5EBDD] p-4 text-xs text-[#21102F]">
          <span className="font-semibold uppercase tracking-[0.18em] text-[#35134F]">
            Safe Development Mode:
          </span>{" "}
          Supabase, Razorpay, Delhivery, or OTP credentials are not configured yet.{" "}
          <Link href="/admin/api-config" className="font-semibold text-[#35134F] underline">
            Inspect API Configuration
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-5">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">{kpi.label}</p>
            <p className="mt-2 font-serif-editorial text-3xl font-semibold text-[#21102F]">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Recent Orders */}
        <section className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#C5A46D]/30 pb-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.24em] text-[#35134F]">
              Recent Orders
            </h2>
            <Link href="/admin/orders" className="text-xs text-[#35134F] underline">
              Manage Orders
            </Link>
          </div>

          {data.recentOrders.length === 0 ? (
            <p className="py-8 text-xs text-[#5C5363]">No customer orders recorded yet.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#C5A46D]/30 text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
                  <tr>
                    <th className="py-2">Order ID</th>
                    <th className="py-2">Client</th>
                    <th className="py-2">Total</th>
                    <th className="py-2">Payment</th>
                    <th className="py-2">Delivery</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C5A46D]/20">
                  {data.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 font-semibold text-[#35134F]">
                        <Link href={`/admin/orders/${o.id}`} className="hover:underline">
                          {o.order_number}
                        </Link>
                      </td>
                      <td className="py-2.5">{o.customer_name}</td>
                      <td className="py-2.5">
                        ₹{Number(o.total_amount_inr).toLocaleString("en-IN")}
                      </td>
                      <td className="py-2.5">{o.payment_status}</td>
                      <td className="py-2.5">{o.delivery_status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock & Recent Activity */}
        <section className="space-y-6 lg:col-span-5">
          <div className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-6">
            <div className="flex items-center justify-between border-b border-[#C5A46D]/30 pb-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.24em] text-[#35134F]">
                Low-Stock Alerts (&le; 5 units)
              </h2>
              <Link href="/admin/inventory" className="text-xs text-[#35134F] underline">
                Inventory
              </Link>
            </div>
            {data.lowStockItems.length === 0 ? (
              <p className="mt-4 text-xs text-[#5C5363]">All perfume volumes are well stocked.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#C5A46D]/25 text-xs">
                {data.lowStockItems.slice(0, 5).map((item) => (
                  <li key={item.sku} className="flex justify-between py-2">
                    <span>
                      {item.productName} ({item.volumeLabel})
                    </span>
                    <span className="font-semibold text-[#8A2C2C]">
                      {item.stockQuantity} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-6">
            <h2 className="border-b border-[#C5A46D]/30 pb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#35134F]">
              Recent Audit Activity
            </h2>
            {data.recentActivity.length === 0 ? (
              <p className="mt-4 text-xs text-[#5C5363]">No recent audit logs.</p>
            ) : (
              <ul className="mt-3 space-y-2.5 text-xs">
                {data.recentActivity.slice(0, 6).map((log) => (
                  <li key={log.id} className="border-b border-[#C5A46D]/20 pb-2">
                    <p className="font-semibold text-[#21102F]">{log.action}</p>
                    <p className="text-[11px] text-[#5C5363]">
                      {log.actor_email || log.actor_type} ·{" "}
                      {new Date(log.created_at).toLocaleString("en-IN")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
