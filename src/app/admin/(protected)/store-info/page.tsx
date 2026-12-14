"use client";

import React, { useEffect, useState } from "react";
import type { StoreSettings } from "@/lib/types";

export default function AdminStoreInfoPage() {
  const [adminPassword, setAdminPassword] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState({
    store_name: "",
    business_address: "",
    city: "",
    state: "",
    pin_code: "",
    contact_mobile: "",
    whatsapp_number: "",
    contact_email: "",
    support_info: "",
    business_hours: "",
    google_maps_link: "",
    instagram_url: "",
    facebook_url: "",
    twitter_url: "",
  });

  const load = async () => {
    const res = await fetch("/api/admin/store-info", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { settings: StoreSettings };
      setForm({
        store_name: d.settings.store_name,
        business_address: d.settings.business_address,
        city: d.settings.city,
        state: d.settings.state,
        pin_code: d.settings.pin_code,
        contact_mobile: d.settings.contact_mobile,
        whatsapp_number: d.settings.whatsapp_number,
        contact_email: d.settings.contact_email,
        support_info: d.settings.support_info,
        business_hours: d.settings.business_hours,
        google_maps_link: d.settings.google_maps_link,
        instagram_url: d.settings.instagram_url,
        facebook_url: d.settings.facebook_url,
        twitter_url: d.settings.twitter_url,
      });
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      const res = await fetch("/api/admin/store-info/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admin_password: adminPassword,
          ...form,
        }),
      });
      const d = (await res.json()) as { saved?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: d.error || "Could not update Store Information." });
      } else {
        setAdminPassword("");
        setMsg({
          type: "ok",
          text: d.message || "Store Information updated and synced to storefront.",
        });
        await load();
      }
    } catch {
      setMsg({ type: "err", text: "Network error saving Store Information." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
          Password-Protected Public Store Profile
        </p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">
          Store Information
        </h1>
        <p className="mt-2 text-xs text-[#5C5363]">
          Updates made here reflect on the storefront Contact page and footer. Administrator password
          verification is required to save changes.
        </p>
      </div>

      {msg && (
        <div
          className={`border p-4 text-xs ${
            msg.type === "ok"
              ? "border-[#35134F] bg-[#F5EBDD] text-[#21102F]"
              : "border-[#8A2C2C] bg-[#FFFDF8] text-[#8A2C2C]"
          }`}
        >
          {msg.text}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 gap-4 border border-[#C5A46D]/50 bg-[#FFFDF8] p-6 sm:grid-cols-2"
      >
        <div className="sm:col-span-2">
          <label className="block text-[10px] uppercase text-[#5C5363]">Store Name *</label>
          <input
            type="text"
            required
            value={form.store_name}
            onChange={(e) => setForm({ ...form, store_name: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[10px] uppercase text-[#5C5363]">Business Address *</label>
          <input
            type="text"
            required
            value={form.business_address}
            onChange={(e) => setForm({ ...form, business_address: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">City *</label>
          <input
            type="text"
            required
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">State *</label>
          <input
            type="text"
            required
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">PIN Code *</label>
          <input
            type="text"
            required
            maxLength={6}
            value={form.pin_code}
            onChange={(e) => setForm({ ...form, pin_code: e.target.value.replace(/[^0-9]/g, "") })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Contact Mobile *</label>
          <input
            type="text"
            required
            value={form.contact_mobile}
            onChange={(e) => setForm({ ...form, contact_mobile: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">WhatsApp Number *</label>
          <input
            type="text"
            required
            value={form.whatsapp_number}
            onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Contact Email *</label>
          <input
            type="email"
            required
            value={form.contact_email}
            onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[10px] uppercase text-[#5C5363]">
            Customer Support Information
          </label>
          <input
            type="text"
            value={form.support_info}
            onChange={(e) => setForm({ ...form, support_info: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Business Hours</label>
          <input
            type="text"
            value={form.business_hours}
            onChange={(e) => setForm({ ...form, business_hours: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Google Maps Link</label>
          <input
            type="url"
            value={form.google_maps_link}
            onChange={(e) => setForm({ ...form, google_maps_link: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Instagram URL</label>
          <input
            type="url"
            value={form.instagram_url}
            onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Facebook URL</label>
          <input
            type="url"
            value={form.facebook_url}
            onChange={(e) => setForm({ ...form, facebook_url: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>

        {/* Admin Password Confirmation */}
        <div className="mt-2 border border-[#35134F] bg-[#F5EBDD]/60 p-5 sm:col-span-2">
          <label className="block text-[11px] font-semibold uppercase tracking-[0.2em] text-[#35134F]">
            Confirm Administrator Password to Save Changes *
          </label>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              type="password"
              required
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Enter your administrator password"
              className="flex-1 border border-[#35134F] bg-[#FFFDF8] px-4 py-2.5 text-sm focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !adminPassword}
              className="border border-[#35134F] bg-[#35134F] px-7 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#FFFDF8] hover:bg-[#21102F] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Verifying & Saving..." : "Verify Password & Save"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
