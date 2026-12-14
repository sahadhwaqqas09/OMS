"use client";

import React, { useEffect, useState } from "react";
import type { Discount } from "@/lib/types";

export default function AdminDiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Discount | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    discount_type: "percentage" | "fixed";
    discount_value: number;
    min_order_amount: number;
    max_discount_amount: string;
    description: string;
  } | null>(null);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [form, setForm] = useState({
    code: "",
    discount_type: "percentage" as "percentage" | "fixed",
    discount_value: 15,
    min_order_amount: 5000,
    max_discount_amount: "",
    usage_limit: "",
    valid_until: "",
    description: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/discounts", { cache: "no-store" });
      if (res.ok) {
        const d = (await res.json()) as { discounts: Discount[] };
        setDiscounts(d.discounts);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: form.code.trim().toUpperCase(),
          discount_type: form.discount_type,
          discount_value: Number(form.discount_value),
          min_order_amount: Number(form.min_order_amount),
          max_discount_amount: form.max_discount_amount ? Number(form.max_discount_amount) : null,
          usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
          valid_until: form.valid_until || null,
          description: form.description || undefined,
          is_active: true,
        }),
      });
      const d = (await res.json()) as { discount?: Discount; error?: string };
      if (!res.ok) {
        setMsg({ type: "err", text: d.error || "Could not add coupon code." });
      } else {
        setMsg({
          type: "ok",
          text: `Coupon ${d.discount?.code} created with minimum shopping limit of ₹${Number(d.discount?.min_order_amount ?? 0).toLocaleString("en-IN")}.`,
        });
        setForm({
          code: "",
          discount_type: "percentage",
          discount_value: 15,
          min_order_amount: 5000,
          max_discount_amount: "",
          usage_limit: "",
          valid_until: "",
          description: "",
        });
        await load();
      }
    } catch {
      setMsg({ type: "err", text: "Network error creating coupon." });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (d: Discount) => {
    setMsg(null);
    const res = await fetch(`/api/admin/discounts/${encodeURIComponent(d.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !d.is_active }),
    });
    if (res.ok) {
      setMsg({
        type: "ok",
        text: `Coupon ${d.code} is now ${!d.is_active ? "Active" : "Paused"}.`,
      });
      await load();
    }
  };

  const saveEdit = async (id: string) => {
    if (!editDraft) return;
    setMsg(null);
    const res = await fetch(`/api/admin/discounts/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        discount_type: editDraft.discount_type,
        discount_value: Number(editDraft.discount_value),
        min_order_amount: Number(editDraft.min_order_amount),
        max_discount_amount: editDraft.max_discount_amount
          ? Number(editDraft.max_discount_amount)
          : null,
        description: editDraft.description || null,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setMsg({ type: "err", text: data.error || "Failed to update coupon." });
    } else {
      setEditingId(null);
      setEditDraft(null);
      setMsg({ type: "ok", text: "Coupon updated." });
      await load();
    }
  };

  const handleDelete = async (d: Discount) => {
    const res = await fetch(`/api/admin/discounts/${encodeURIComponent(d.id)}`, {
      method: "DELETE",
    });
    setConfirmDelete(null);
    if (res.ok) {
      setMsg({ type: "ok", text: `Coupon ${d.code} deleted.` });
      await load();
    }
  };

  return (
    <div className="max-w-6xl space-y-8">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
          Privilege Codes &amp; Shopping Thresholds
        </p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">
          Discounts &amp; Coupons
        </h1>
      </div>

      {/* Add Coupon Form */}
      <form
        onSubmit={handleCreate}
        className="border border-[#C5A46D]/50 bg-[#F5EBDD]/50 p-6 space-y-4"
      >
        <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#35134F]">
          Add New Coupon Code
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Coupon Code *
            </label>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="e.g. ROYAL15"
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs uppercase tracking-wider"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Discount Type *
            </label>
            <select
              value={form.discount_type}
              onChange={(e) =>
                setForm({ ...form, discount_type: e.target.value as "percentage" | "fixed" })
              }
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (₹)</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              {form.discount_type === "percentage" ? "Discount Percentage (%) *" : "Discount Amount (₹) *"}
            </label>
            <input
              type="number"
              min={1}
              max={form.discount_type === "percentage" ? 100 : undefined}
              required
              value={form.discount_value}
              onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })}
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Minimum Shopping Limit (₹) *
            </label>
            <input
              type="number"
              min={0}
              required
              value={form.min_order_amount}
              onChange={(e) => setForm({ ...form, min_order_amount: Number(e.target.value) })}
              placeholder="e.g. 5000"
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Max Discount Cap (₹, Optional)
            </label>
            <input
              type="number"
              min={1}
              value={form.max_discount_amount}
              onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
              placeholder="No cap"
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Usage Limit (Optional)
            </label>
            <input
              type="number"
              min={1}
              value={form.usage_limit}
              onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
              placeholder="Unlimited"
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Expiry Date (Optional)
            </label>
            <input
              type="date"
              value={form.valid_until}
              onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
              Description (Shown in Bag)
            </label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="e.g. 15% privilege on ₹5,000+"
              className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="border border-[#35134F] bg-[#35134F] px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#FFFDF8] hover:bg-[#21102F] disabled:opacity-50"
        >
          {submitting ? "Creating..." : "Create Coupon Code"}
        </button>
      </form>

      {msg && (
        <div
          className={`border p-3 text-xs ${
            msg.type === "ok"
              ? "border-[#35134F] bg-[#F5EBDD] text-[#21102F]"
              : "border-[#8A2C2C] bg-[#FFFDF8] text-[#8A2C2C]"
          }`}
        >
          {msg.text}
        </div>
      )}

      {confirmDelete && (
        <div className="border border-[#8A2C2C] bg-[#FFFDF8] p-5">
          <p className="text-sm font-semibold text-[#8A2C2C]">
            Confirm Deletion: Delete coupon &ldquo;{confirmDelete.code}&rdquo;?
          </p>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={() => handleDelete(confirmDelete)}
              className="border border-[#8A2C2C] bg-[#8A2C2C] px-4 py-2 text-xs uppercase text-[#FFFDF8]"
            >
              Confirm Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className="border border-[#35134F] px-4 py-2 text-xs uppercase text-[#35134F]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Coupons Table */}
      {loading ? (
        <p className="text-xs text-[#5C5363]">Loading coupons...</p>
      ) : discounts.length === 0 ? (
        <div className="border border-[#C5A46D]/40 bg-[#FFFDF8] p-10 text-center text-xs text-[#5C5363]">
          No coupon codes created yet.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#C5A46D]/50 bg-[#FFFDF8]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.18em]">
              <tr>
                <th className="px-4 py-3">Coupon Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Shopping Limit</th>
                <th className="px-4 py-3">Max Cap</th>
                <th className="px-4 py-3">Uses</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A46D]/25">
              {discounts.map((d) => {
                const isEditing = editingId === d.id && editDraft;
                return (
                  <tr key={d.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold tracking-wider text-[#35134F]">{d.code}</p>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.description}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, description: e.target.value })
                          }
                          placeholder="Description"
                          className="mt-1 w-full border border-[#35134F] px-2 py-1 text-[11px]"
                        />
                      ) : (
                        <p className="text-[11px] text-[#5C5363]">{d.description || "—"}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <div className="flex gap-1">
                          <select
                            value={editDraft.discount_type}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                discount_type: e.target.value as "percentage" | "fixed",
                              })
                            }
                            className="border border-[#35134F] px-1 py-1"
                          >
                            <option value="percentage">%</option>
                            <option value="fixed">₹</option>
                          </select>
                          <input
                            type="number"
                            min={1}
                            value={editDraft.discount_value}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, discount_value: Number(e.target.value) })
                            }
                            className="w-16 border border-[#35134F] px-2 py-1"
                          />
                        </div>
                      ) : d.discount_type === "percentage" ? (
                        `${d.discount_value}%`
                      ) : (
                        `₹${Number(d.discount_value).toLocaleString("en-IN")}`
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          value={editDraft.min_order_amount}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              min_order_amount: Number(e.target.value),
                            })
                          }
                          className="w-24 border border-[#35134F] px-2 py-1"
                        />
                      ) : (
                        `₹${Number(d.min_order_amount).toLocaleString("en-IN")}`
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#5C5363]">
                      {isEditing ? (
                        <input
                          type="number"
                          min={1}
                          value={editDraft.max_discount_amount}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, max_discount_amount: e.target.value })
                          }
                          placeholder="None"
                          className="w-20 border border-[#35134F] px-2 py-1"
                        />
                      ) : d.max_discount_amount ? (
                        `₹${Number(d.max_discount_amount).toLocaleString("en-IN")}`
                      ) : (
                        "None"
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#5C5363]">
                      {d.used_count}
                      {d.usage_limit ? ` / ${d.usage_limit}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActive(d)}
                        className={`border px-2.5 py-1 text-[10px] uppercase tracking-wider ${
                          d.is_active
                            ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                            : "border-[#C5A46D] text-[#5C5363]"
                        }`}
                      >
                        {d.is_active ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => saveEdit(d.id)}
                            className="border border-[#35134F] bg-[#35134F] px-3 py-1 text-[10px] uppercase text-[#FFFDF8]"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft(null);
                            }}
                            className="border border-[#C5A46D] px-3 py-1 text-[10px] uppercase"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(d.id);
                              setEditDraft({
                                discount_type: d.discount_type,
                                discount_value: d.discount_value,
                                min_order_amount: d.min_order_amount,
                                max_discount_amount: d.max_discount_amount
                                  ? String(d.max_discount_amount)
                                  : "",
                                description: d.description || "",
                              });
                            }}
                            className="border border-[#35134F] px-3 py-1 text-[10px] uppercase text-[#35134F]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(d)}
                            className="border border-[#8A2C2C] px-3 py-1 text-[10px] uppercase text-[#8A2C2C]"
                          >
                            Delete
                          </button>
                        </div>
                      )}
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
