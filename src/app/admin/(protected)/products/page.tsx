"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/types";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      if (res.ok) {
        const d = (await res.json()) as { products: Product[] };
        setProducts(d.products);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, []);

  const togglePublish = async (p: Product) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !p.is_published }),
    });
    if (res.ok) {
      setStatusMsg(
        `${p.name} is now ${!p.is_published ? "published on storefront" : "unpublished"}.`
      );
      await loadProducts();
    }
  };

  const handleDelete = async (p: Product) => {
    const res = await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
    if (res.ok) {
      setConfirmDelete(null);
      setStatusMsg(`Deleted "${p.name}".`);
      await loadProducts();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C5A46D]/40 pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">Catalogue</p>
          <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">Products</h1>
        </div>
        <Link
          href="/admin/products/new"
          className="border border-[#35134F] bg-[#35134F] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#FFFDF8]"
        >
          Add New Perfume
        </Link>
      </div>

      {statusMsg && (
        <div className="border border-[#C5A46D] bg-[#F5EBDD] px-4 py-3 text-xs text-[#21102F]">
          {statusMsg}
        </div>
      )}

      {confirmDelete && (
        <div className="border border-[#8A2C2C] bg-[#FFFDF8] p-5">
          <p className="text-sm font-semibold text-[#8A2C2C]">
            Confirm Deletion: Are you sure you want to permanently delete &ldquo;
            {confirmDelete.name}&rdquo;?
          </p>
          <p className="mt-1 text-xs text-[#5C5363]">
            This removes all associated volumes and images from the storefront immediately.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => handleDelete(confirmDelete)}
              className="border border-[#8A2C2C] bg-[#8A2C2C] px-5 py-2 text-xs uppercase tracking-[0.18em] text-[#FFFDF8]"
            >
              Confirm Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className="border border-[#35134F] px-5 py-2 text-xs uppercase tracking-[0.18em] text-[#35134F]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="py-10 text-xs text-[#5C5363]">Loading products...</p>
      ) : (
        <div className="overflow-x-auto border border-[#C5A46D]/50 bg-[#FFFDF8]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.2em] text-[#21102F]">
              <tr>
                <th className="px-4 py-3">Perfume</th>
                <th className="px-4 py-3">Family</th>
                <th className="px-4 py-3">Volumes &amp; Prices</th>
                <th className="px-4 py-3">Flags</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C5A46D]/25">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.images[0]?.image_url ?? "/images/royal-oud-signature.jpg"}
                        alt={p.name}
                        className="h-12 w-10 border border-[#C5A46D]/40 object-cover"
                      />
                      <div>
                        <p className="font-serif-editorial text-lg text-[#21102F]">{p.name}</p>
                        <p className="text-[11px] text-[#5C5363]">{p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">{p.fragrance_family}</td>
                  <td className="px-4 py-3">
                    <div className="space-y-0.5">
                      {p.volumes.map((v) => (
                        <div key={v.id}>
                          {v.volume_label}: ₹{Number(v.price_inr).toLocaleString("en-IN")} (
                          {v.stock_quantity})
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {p.is_featured && (
                        <span className="border border-[#C5A46D] px-1.5 py-0.5 text-[10px]">
                          Featured
                        </span>
                      )}
                      {p.is_best_seller && (
                        <span className="border border-[#35134F] px-1.5 py-0.5 text-[10px]">
                          Best Seller
                        </span>
                      )}
                      {p.is_new_arrival && (
                        <span className="bg-[#35134F] px-1.5 py-0.5 text-[10px] text-[#FFFDF8]">
                          New
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => togglePublish(p)}
                      className={`border px-2.5 py-1 text-[10px] uppercase tracking-wider ${
                        p.is_published
                          ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                          : "border-[#C5A46D] text-[#5C5363]"
                      }`}
                    >
                      {p.is_published ? "Published" : "Unpublished"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="border border-[#35134F] px-3 py-1.5 text-[10px] uppercase tracking-wider text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(p)}
                        className="border border-[#8A2C2C] px-3 py-1.5 text-[10px] uppercase tracking-wider text-[#8A2C2C] hover:bg-[#8A2C2C] hover:text-[#FFFDF8]"
                      >
                        Delete
                      </button>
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
