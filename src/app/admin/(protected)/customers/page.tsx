"use client";

import React, { useEffect, useState } from "react";

interface CustomerRow {
  email: string;
  name: string;
  mobile: string;
  city: string;
  orderCount: number;
  totalSpentInr: number;
  lastOrderAt: string;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/customers", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { customers?: CustomerRow[] } | null) => {
        if (d?.customers) setCustomers(d.customers);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">Clientèle</p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">Customers</h1>
      </div>

      {loading ? (
        <p className="text-xs text-[#5C5363]">Loading customers...</p>
      ) : customers.length === 0 ? (
        <div className="border border-[#C5A46D]/40 bg-[#FFFDF8] p-10 text-center text-xs text-[#5C5363]">
          No customer profiles yet. Customers appear automatically when orders are placed.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#C5A46D]/50 bg-[#FFFDF8]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.2em]">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Mobile</th>
                <th className="px-4 py-3">City / State</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A46D]/25">
              {customers.map((c) => (
                <tr key={c.email}>
                  <td className="px-4 py-3 font-medium text-[#21102F]">{c.name}</td>
                  <td className="px-4 py-3">{c.email}</td>
                  <td className="px-4 py-3">{c.mobile}</td>
                  <td className="px-4 py-3">{c.city}</td>
                  <td className="px-4 py-3">{c.orderCount}</td>
                  <td className="px-4 py-3 font-semibold">
                    ₹{c.totalSpentInr.toLocaleString("en-IN")}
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
