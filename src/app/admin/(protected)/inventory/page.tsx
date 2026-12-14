"use client";

import React, { useEffect, useState } from "react";
import type { ProductVolume } from "@/lib/types";

type VolumeRow = ProductVolume & { product_name: string };

export default function AdminInventoryPage() {
  const [volumes, setVolumes] = useState<VolumeRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/volumes", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { volumes: VolumeRow[] };
      setVolumes(d.volumes);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const adjustStock = async (v: VolumeRow, nextStock: number) => {
    const res = await fetch("/api/admin/volumes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: v.id,
        stock_quantity: Math.max(0, nextStock),
        is_available: nextStock > 0,
      }),
    });
    if (res.ok) {
      setMsg(`Updated stock for ${v.product_name} (${v.volume_label}).`);
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">Stock Ledger</p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">Inventory</h1>
      </div>

      {msg && <p className="border border-[#35134F] bg-[#F5EBDD] p-3 text-xs">{msg}</p>}

      <div className="overflow-x-auto border border-[#C5A46D]/50 bg-[#FFFDF8]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.2em]">
            <tr>
              <th className="px-4 py-3">Perfume</th>
              <th className="px-4 py-3">Volume</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">On Hand</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Quick Restock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#C5A46D]/25">
            {volumes.map((v) => (
              <tr key={v.id}>
                <td className="px-4 py-3 font-medium text-[#21102F]">{v.product_name}</td>
                <td className="px-4 py-3">{v.volume_label}</td>
                <td className="px-4 py-3 text-[#5C5363]">{v.sku}</td>
                <td className="px-4 py-3 font-semibold">{v.stock_quantity}</td>
                <td className="px-4 py-3">
                  <span
                    className={
                      v.stock_quantity === 0
                        ? "text-[#8A2C2C]"
                        : v.stock_quantity <= 5
                          ? "text-[#B57B1E]"
                          : "text-[#35134F]"
                    }
                  >
                    {v.stock_quantity === 0
                      ? "Out of Stock"
                      : v.stock_quantity <= 5
                        ? "Low Stock"
                        : "Healthy"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => adjustStock(v, v.stock_quantity - 1)}
                      className="border border-[#C5A46D] px-2.5 py-1"
                    >
                      −1
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustStock(v, v.stock_quantity + 5)}
                      className="border border-[#35134F] bg-[#35134F] px-3 py-1 text-[#FFFDF8]"
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustStock(v, 0)}
                      className="border border-[#8A2C2C] px-2.5 py-1 text-[#8A2C2C]"
                    >
                      Mark 0
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
