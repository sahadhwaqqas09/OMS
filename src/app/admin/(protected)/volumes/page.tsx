"use client";

import React, { useEffect, useState } from "react";
import type { Product, ProductVolume } from "@/lib/types";

type VolumeRow = ProductVolume & { product_name: string; product_slug: string };

export default function AdminVolumesPage() {
  const [volumes, setVolumes] = useState<VolumeRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    volume_ml: number;
    price_inr: number;
    stock_quantity: number;
    sku: string;
    is_available: boolean;
  } | null>(null);

  const [newForm, setNewForm] = useState({
    product_id: "",
    volume_ml: 30,
    price_inr: 2500,
    stock_quantity: 10,
    sku: "",
    is_available: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [vRes, pRes] = await Promise.all([
        fetch("/api/admin/volumes", { cache: "no-store" }),
        fetch("/api/admin/products", { cache: "no-store" }),
      ]);
      if (vRes.ok) {
        const vd = (await vRes.json()) as { volumes: VolumeRow[] };
        setVolumes(vd.volumes);
      }
      if (pRes.ok) {
        const pd = (await pRes.json()) as { products: Product[] };
        setProducts(pd.products);
        if (!newForm.product_id && pd.products[0]) {
          setNewForm((f) => ({ ...f, product_id: pd.products[0].id }));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/admin/volumes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newForm,
        volume_ml: Number(newForm.volume_ml),
        price_inr: Number(newForm.price_inr),
        stock_quantity: Number(newForm.stock_quantity),
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) setErr(d.error || "Failed to add volume.");
    else {
      setMsg("Volume & price added. Storefront updated.");
      setNewForm((f) => ({ ...f, sku: "" }));
      await load();
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!editDraft) return;
    setMsg(null);
    setErr(null);
    const res = await fetch("/api/admin/volumes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        volume_ml: Number(editDraft.volume_ml),
        price_inr: Number(editDraft.price_inr),
        stock_quantity: Number(editDraft.stock_quantity),
        sku: editDraft.sku,
        is_available: editDraft.is_available,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) setErr(d.error || "Update failed.");
    else {
      setEditingId(null);
      setEditDraft(null);
      setMsg("Volume pricing & stock saved.");
      await load();
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/volumes?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setMsg("Volume deleted.");
    await load();
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
          Independent Multi-Volume Control
        </p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">
          Volume &amp; Pricing Manager
        </h1>
      </div>

      {/* Add Volume Form */}
      <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 border border-[#C5A46D]/50 bg-[#F5EBDD]/50 p-5 sm:grid-cols-6">
        <div className="sm:col-span-2">
          <label className="block text-[10px] uppercase text-[#5C5363]">Perfume</label>
          <select
            value={newForm.product_id}
            onChange={(e) => setNewForm({ ...newForm, product_id: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Volume (ml)</label>
          <input
            type="number"
            min={1}
            required
            value={newForm.volume_ml}
            onChange={(e) => setNewForm({ ...newForm, volume_ml: Number(e.target.value) })}
            className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Price (₹)</label>
          <input
            type="number"
            min={1}
            required
            value={newForm.price_inr}
            onChange={(e) => setNewForm({ ...newForm, price_inr: Number(e.target.value) })}
            className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Stock &amp; SKU</label>
          <div className="mt-1 flex gap-1">
            <input
              type="number"
              min={0}
              required
              value={newForm.stock_quantity}
              onChange={(e) => setNewForm({ ...newForm, stock_quantity: Number(e.target.value) })}
              className="w-16 border border-[#C5A46D] bg-[#FFFDF8] px-2 py-2 text-xs"
            />
            <input
              type="text"
              required
              value={newForm.sku}
              onChange={(e) => setNewForm({ ...newForm, sku: e.target.value })}
              placeholder="SKU"
              className="w-full border border-[#C5A46D] bg-[#FFFDF8] px-2 py-2 text-xs"
            />
          </div>
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full border border-[#35134F] bg-[#35134F] py-2 text-xs uppercase tracking-[0.18em] text-[#FFFDF8]"
          >
            Add Volume
          </button>
        </div>
      </form>

      {msg && <p className="border border-[#35134F] bg-[#F5EBDD] p-3 text-xs">{msg}</p>}
      {err && <p className="border border-[#8A2C2C] p-3 text-xs text-[#8A2C2C]">{err}</p>}

      {loading ? (
        <p className="text-xs text-[#5C5363]">Loading volumes...</p>
      ) : (
        <div className="overflow-x-auto border border-[#C5A46D]/50 bg-[#FFFDF8]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.2em]">
              <tr>
                <th className="px-4 py-3">Perfume</th>
                <th className="px-4 py-3">Volume</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A46D]/25">
              {volumes.map((v) => {
                const isEditing = editingId === v.id && editDraft;
                const avail = v.is_available && v.stock_quantity > 0;
                return (
                  <tr key={v.id}>
                    <td className="px-4 py-3 font-medium text-[#21102F]">{v.product_name}</td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editDraft.volume_ml}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, volume_ml: Number(e.target.value) })
                          }
                          className="w-20 border border-[#35134F] px-2 py-1"
                        />
                      ) : (
                        v.volume_label
                      )}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {isEditing ? (
                        <input
                          type="number"
                          value={editDraft.price_inr}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, price_inr: Number(e.target.value) })
                          }
                          className="w-24 border border-[#35134F] px-2 py-1"
                        />
                      ) : (
                        `₹${Number(v.price_inr).toLocaleString("en-IN")}`
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#5C5363]">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft.sku}
                          onChange={(e) => setEditDraft({ ...editDraft, sku: e.target.value })}
                          className="w-28 border border-[#35134F] px-2 py-1"
                        />
                      ) : (
                        v.sku
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          value={editDraft.stock_quantity}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, stock_quantity: Number(e.target.value) })
                          }
                          className="w-16 border border-[#35134F] px-2 py-1"
                        />
                      ) : (
                        v.stock_quantity
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <label className="inline-flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={editDraft.is_available}
                            onChange={(e) =>
                              setEditDraft({ ...editDraft, is_available: e.target.checked })
                            }
                          />
                          Available
                        </label>
                      ) : (
                        <span className={avail ? "text-[#35134F]" : "text-[#8A2C2C]"}>
                          {avail ? "Available" : "Out of stock"}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(v.id)}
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
                              setEditingId(v.id);
                              setEditDraft({
                                volume_ml: v.volume_ml,
                                price_inr: v.price_inr,
                                stock_quantity: v.stock_quantity,
                                sku: v.sku,
                                is_available: v.is_available,
                              });
                            }}
                            className="border border-[#35134F] px-3 py-1 text-[10px] uppercase text-[#35134F]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(v.id)}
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
