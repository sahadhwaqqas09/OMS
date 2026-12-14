"use client";

import React, { useEffect, useState } from "react";
import type { Discount, StoreSettings } from "@/lib/types";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [desc, setDesc] = useState("");
  const [dtype, setDtype] = useState<"percentage" | "fixed">("percentage");
  const [dval, setDval] = useState(10);
  const [minOrder, setMinOrder] = useState(3000);

  const load = async () => {
    const res = await fetch("/api/admin/settings", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { settings: StoreSettings; discounts: Discount[] };
      setSettings(d.settings);
      setDiscounts(d.discounts);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        hero_headline: settings.hero_headline,
        hero_subheadline: settings.hero_subheadline,
        standard_delivery_fee_inr: Number(settings.standard_delivery_fee_inr),
        free_shipping_threshold_inr: Number(settings.free_shipping_threshold_inr),
      }),
    });
    if (res.ok) setMsg("Website settings saved.");
  };

  const addDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        description: desc,
        discount_type: dtype,
        discount_value: Number(dval),
        min_order_amount: Number(minOrder),
      }),
    });
    if (res.ok) {
      setCode("");
      setDesc("");
      setMsg("Discount code created.");
      await load();
    }
  };

  if (!settings) return <p className="text-xs text-[#5C5363]">Loading settings...</p>;

  return (
    <div className="max-w-4xl space-y-8">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">Editorial &amp; Fees</p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">Website Settings</h1>
      </div>

      {msg && <p className="border border-[#35134F] bg-[#F5EBDD] p-3 text-xs">{msg}</p>}

      <form onSubmit={saveSettings} className="space-y-4 border border-[#C5A46D]/50 bg-[#FFFDF8] p-6">
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Hero Headline</label>
          <input
            type="text"
            value={settings.hero_headline}
            onChange={(e) => setSettings({ ...settings, hero_headline: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Hero Supporting Copy</label>
          <input
            type="text"
            value={settings.hero_subheadline}
            onChange={(e) => setSettings({ ...settings, hero_subheadline: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[10px] uppercase text-[#5C5363]">
              Standard Delivery Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={settings.standard_delivery_fee_inr}
              onChange={(e) =>
                setSettings({ ...settings, standard_delivery_fee_inr: Number(e.target.value) })
              }
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase text-[#5C5363]">
              Free Shipping Threshold (₹)
            </label>
            <input
              type="number"
              min={0}
              value={settings.free_shipping_threshold_inr}
              onChange={(e) =>
                setSettings({ ...settings, free_shipping_threshold_inr: Number(e.target.value) })
              }
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          className="border border-[#35134F] bg-[#35134F] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#FFFDF8]"
        >
          Save Website Settings
        </button>
      </form>

      {/* Discount Codes */}
      <section className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-6 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#35134F]">
          Privilege &amp; Discount Codes
        </h2>

        <form onSubmit={addDiscount} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="CODE"
            className="border border-[#C5A46D] px-3 py-2 text-xs uppercase"
          />
          <select
            value={dtype}
            onChange={(e) => setDtype(e.target.value as "percentage" | "fixed")}
            className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed (₹)</option>
          </select>
          <input
            type="number"
            min={1}
            required
            value={dval}
            onChange={(e) => setDval(Number(e.target.value))}
            placeholder="Value"
            className="border border-[#C5A46D] px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={0}
            value={minOrder}
            onChange={(e) => setMinOrder(Number(e.target.value))}
            placeholder="Min order ₹"
            className="border border-[#C5A46D] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="border border-[#35134F] bg-[#35134F] px-4 py-2 text-xs uppercase tracking-wider text-[#FFFDF8]"
          >
            Add Code
          </button>
          <input
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Description"
            className="border border-[#C5A46D] px-3 py-2 text-xs sm:col-span-5"
          />
        </form>

        <ul className="divide-y divide-[#C5A46D]/25 text-xs">
          {discounts.map((d) => (
            <li key={d.id} className="flex justify-between py-2.5">
              <div>
                <span className="font-semibold text-[#35134F]">{d.code}</span> —{" "}
                {d.discount_type === "percentage" ? `${d.discount_value}%` : `₹${d.discount_value}`}{" "}
                off (min ₹{d.min_order_amount})
              </div>
              <span className="text-[#5C5363]">{d.is_active ? "Active" : "Inactive"}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
