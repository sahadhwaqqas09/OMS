"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { FRAGRANCE_FAMILIES, type Product, type ProductCategory } from "@/lib/types";

export default function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [newVolMl, setNewVolMl] = useState(150);
  const [newVolPrice, setNewVolPrice] = useState(8200);
  const [newVolStock, setNewVolStock] = useState(10);
  const [newVolSku, setNewVolSku] = useState("");

  const load = async () => {
    const [pRes, cRes] = await Promise.all([
      fetch(`/api/admin/products/${id}`, { cache: "no-store" }),
      fetch("/api/admin/categories", { cache: "no-store" }),
    ]);
    if (pRes.ok) {
      const pd = (await pRes.json()) as { product: Product };
      setProduct(pd.product);
    }
    if (cRes.ok) {
      const cd = (await cRes.json()) as { categories: ProductCategory[] };
      setCategories(cd.categories);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [id]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setMsg(null);
    setErr(null);
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: product.name,
        slug: product.slug,
        brand: product.brand,
        category_id: product.category_id,
        fragrance_family: product.fragrance_family,
        concentration: product.concentration,
        short_description: product.short_description,
        description: product.description,
        top_notes: product.top_notes,
        heart_notes: product.heart_notes,
        base_notes: product.base_notes,
        is_featured: product.is_featured,
        is_best_seller: product.is_best_seller,
        is_new_arrival: product.is_new_arrival,
        is_published: product.is_published,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) setErr(d.error || "Update failed.");
    else setMsg("Product details saved and synced to storefront.");
  };

  const handleUploadImage = async (file: File) => {
    if (!product) return;
    setMsg(null);
    setErr(null);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("isPrimary", product.images.length === 0 ? "true" : "false");
    const res = await fetch(`/api/admin/products/${product.id}/images`, {
      method: "POST",
      body: fd,
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) setErr(d.error || "Image upload failed.");
    else {
      setMsg("Image uploaded.");
      await load();
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!product) return;
    await fetch(`/api/admin/products/${product.id}/images?imageId=${imageId}`, {
      method: "DELETE",
    });
    await load();
  };

  const handleAddVolume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setErr(null);
    const res = await fetch("/api/admin/volumes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_id: product.id,
        volume_ml: Number(newVolMl),
        price_inr: Number(newVolPrice),
        stock_quantity: Number(newVolStock),
        sku:
          newVolSku.trim() ||
          `OMS-${product.slug.slice(0, 6).toUpperCase().replace(/-/g, "")}-${newVolMl}ML`,
        is_available: true,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (!res.ok) setErr(d.error || "Could not add volume.");
    else {
      setNewVolSku("");
      setMsg("Volume option added.");
      await load();
    }
  };

  if (loading) return <p className="py-10 text-xs text-[#5C5363]">Loading product...</p>;
  if (!product) return <p className="py-10 text-xs text-[#8A2C2C]">Product not found.</p>;

  return (
    <div className="max-w-5xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#C5A46D]/40 pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">Edit Perfume</p>
          <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">{product.name}</h1>
        </div>
        <div className="flex gap-3">
          <Link
            href={`/products/${product.slug}`}
            target="_blank"
            className="border border-[#35134F] px-4 py-2 text-xs uppercase tracking-[0.18em] text-[#35134F]"
          >
            Preview Storefront
          </Link>
          <Link
            href="/admin/products"
            className="border border-[#C5A46D] px-4 py-2 text-xs uppercase tracking-[0.18em]"
          >
            All Products
          </Link>
        </div>
      </div>

      {msg && <div className="border border-[#35134F] bg-[#F5EBDD] p-3 text-xs">{msg}</div>}
      {err && <div className="border border-[#8A2C2C] p-3 text-xs text-[#8A2C2C]">{err}</div>}

      {/* Details Form */}
      <form onSubmit={handleSaveDetails} className="grid grid-cols-1 gap-4 border border-[#C5A46D]/50 bg-[#FFFDF8] p-6 sm:grid-cols-2">
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Name</label>
          <input
            type="text"
            value={product.name}
            onChange={(e) => setProduct({ ...product, name: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Brand</label>
          <input
            type="text"
            value={product.brand}
            onChange={(e) => setProduct({ ...product, brand: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Fragrance Family</label>
          <select
            value={product.fragrance_family}
            onChange={(e) =>
              setProduct({
                ...product,
                fragrance_family: e.target.value as Product["fragrance_family"],
              })
            }
            className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-sm"
          >
            {FRAGRANCE_FAMILIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] uppercase text-[#5C5363]">Category</label>
          <select
            value={product.category_id ?? ""}
            onChange={(e) => setProduct({ ...product, category_id: e.target.value || null })}
            className="mt-1 w-full border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-sm"
          >
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[10px] uppercase text-[#5C5363]">Short Description</label>
          <input
            type="text"
            value={product.short_description}
            onChange={(e) => setProduct({ ...product, short_description: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[10px] uppercase text-[#5C5363]">Description</label>
          <textarea
            rows={4}
            value={product.description}
            onChange={(e) => setProduct({ ...product, description: e.target.value })}
            className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-6 sm:col-span-2 text-xs">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={product.is_featured}
              onChange={(e) => setProduct({ ...product, is_featured: e.target.checked })}
            />
            Featured
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={product.is_best_seller}
              onChange={(e) => setProduct({ ...product, is_best_seller: e.target.checked })}
            />
            Best Seller
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={product.is_new_arrival}
              onChange={(e) => setProduct({ ...product, is_new_arrival: e.target.checked })}
            />
            New Arrival
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={product.is_published}
              onChange={(e) => setProduct({ ...product, is_published: e.target.checked })}
            />
            Published
          </label>
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="border border-[#35134F] bg-[#35134F] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#FFFDF8]"
          >
            Save Details
          </button>
        </div>
      </form>

      {/* Images Section */}
      <section className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#35134F]">
            Product Photography
          </h2>
          <label className="cursor-pointer border border-[#35134F] px-4 py-2 text-xs uppercase tracking-wider text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]">
            Upload Image
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUploadImage(file);
              }}
            />
          </label>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {product.images.map((img) => (
            <div key={img.id} className="border border-[#C5A46D]/40 p-2">
              <img src={img.image_url} alt={img.alt_text} className="aspect-[3/4] w-full object-cover" />
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span>{img.is_primary ? "Primary" : "Gallery"}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteImage(img.id)}
                  className="text-[#8A2C2C] underline"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Volumes quick view */}
      <section className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#35134F]">
            Bottle Volumes ({product.volumes.length})
          </h2>
          <Link href="/admin/volumes" className="text-xs text-[#35134F] underline">
            Open Full Volume &amp; Pricing Manager
          </Link>
        </div>

        <form onSubmit={handleAddVolume} className="mt-4 grid grid-cols-2 gap-3 border border-[#C5A46D]/35 bg-[#F5EBDD]/40 p-4 sm:grid-cols-5">
          <input
            type="number"
            min={1}
            value={newVolMl}
            onChange={(e) => setNewVolMl(Number(e.target.value))}
            placeholder="ml"
            className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={1}
            value={newVolPrice}
            onChange={(e) => setNewVolPrice(Number(e.target.value))}
            placeholder="Price INR"
            className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={0}
            value={newVolStock}
            onChange={(e) => setNewVolStock(Number(e.target.value))}
            placeholder="Stock"
            className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={newVolSku}
            onChange={(e) => setNewVolSku(e.target.value)}
            placeholder="SKU (optional)"
            className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="border border-[#35134F] bg-[#35134F] px-3 py-2 text-xs uppercase tracking-wider text-[#FFFDF8]"
          >
            Add Volume
          </button>
        </form>
      </section>
    </div>
  );
}
