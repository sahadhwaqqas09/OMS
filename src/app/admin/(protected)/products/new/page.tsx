"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FRAGRANCE_FAMILIES, type ProductCategory } from "@/lib/types";

export default function AdminNewProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [brand, setBrand] = useState("ONE MAN SHOW PERFUMES");
  const [categoryId, setCategoryId] = useState("");
  const [family, setFamily] = useState<string>("Woody");
  const [concentration, setConcentration] = useState("Extrait de Parfum");
  const [shortDesc, setShortDesc] = useState("");
  const [description, setDescription] = useState("");
  const [topNotes, setTopNotes] = useState("Bergamot, Black Pepper");
  const [heartNotes, setHeartNotes] = useState("Atlas Cedarwood, Saffron");
  const [baseNotes, setBaseNotes] = useState("Aged Agarwood, Ambergris");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isPublished, setIsPublished] = useState(true);

  const [volumes, setVolumes] = useState([
    { volume_ml: 30, price_inr: 2400, sku: "", stock_quantity: 15, is_available: true },
    { volume_ml: 50, price_inr: 3900, sku: "", stock_quantity: 15, is_available: true },
    { volume_ml: 100, price_inr: 6400, sku: "", stock_quantity: 10, is_available: true },
  ]);

  const [imageFile, setImageFile] = useState<File | null>(null);

  useEffect(() => {
    fetch("/api/admin/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { categories?: ProductCategory[] } | null) => {
        if (d?.categories) setCategories(d.categories);
      })
      .catch(() => {});
  }, []);

  const autoSlug = (val: string) =>
    val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const finalSlug = slug.trim() || autoSlug(name);
      const preparedVolumes = volumes.map((v) => ({
        volume_ml: Number(v.volume_ml),
        volume_label: `${v.volume_ml} ml`,
        price_inr: Number(v.price_inr),
        sku:
          v.sku.trim() ||
          `OMS-${finalSlug.slice(0, 6).toUpperCase().replace(/-/g, "")}-${v.volume_ml}ML`,
        stock_quantity: Number(v.stock_quantity),
        is_available: v.is_available,
      }));

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: finalSlug,
          brand,
          category_id: categoryId || null,
          fragrance_family: family,
          short_description: shortDesc,
          description,
          top_notes: topNotes.split(",").map((s) => s.trim()).filter(Boolean),
          heart_notes: heartNotes.split(",").map((s) => s.trim()).filter(Boolean),
          base_notes: baseNotes.split(",").map((s) => s.trim()).filter(Boolean),
          concentration,
          is_featured: isFeatured,
          is_best_seller: isBestSeller,
          is_new_arrival: isNewArrival,
          is_published: isPublished,
          volumes: preparedVolumes,
          images: [],
        }),
      });

      const data = (await res.json()) as { product?: { id: string }; error?: string };
      if (!res.ok || !data.product) {
        setError(data.error || "Could not create product.");
        setSubmitting(false);
        return;
      }

      if (imageFile) {
        const fd = new FormData();
        fd.append("file", imageFile);
        fd.append("isPrimary", "true");
        await fetch(`/api/admin/products/${data.product.id}/images`, {
          method: "POST",
          body: fd,
        });
      }

      router.push(`/admin/products/${data.product.id}`);
    } catch {
      setError("Network error creating product.");
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">Catalogue</p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">Add New Perfume</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 border border-[#C5A46D]/50 bg-[#FFFDF8] p-6 sm:grid-cols-2">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Perfume Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slug) setSlug(autoSlug(e.target.value));
              }}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              URL Slug *
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(autoSlug(e.target.value))}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Brand Name *
            </label>
            <input
              type="text"
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Fragrance Family *
            </label>
            <select
              value={family}
              onChange={(e) => setFamily(e.target.value)}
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
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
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
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Concentration
            </label>
            <input
              type="text"
              value={concentration}
              onChange={(e) => setConcentration(e.target.value)}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Short Description *
            </label>
            <input
              type="text"
              required
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Full Editorial Description *
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Top Notes (comma-separated)
            </label>
            <input
              type="text"
              value={topNotes}
              onChange={(e) => setTopNotes(e.target.value)}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Heart Notes (comma-separated)
            </label>
            <input
              type="text"
              value={heartNotes}
              onChange={(e) => setHeartNotes(e.target.value)}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Base Notes (comma-separated)
            </label>
            <input
              type="text"
              value={baseNotes}
              onChange={(e) => setBaseNotes(e.target.value)}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Primary Product Image (JPG, PNG, WEBP up to 5MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
              className="mt-1 block text-xs"
            />
          </div>
          <div className="flex flex-wrap gap-6 sm:col-span-2 pt-2 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
              />
              Best Seller
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
              />
              New Arrival
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              Publish Immediately
            </label>
          </div>
        </div>

        {/* Multi-Volume Pricing Table */}
        <div className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.22em] text-[#35134F]">
              Volumes &amp; Independent Pricing
            </h2>
            <button
              type="button"
              onClick={() =>
                setVolumes((prev) => [
                  ...prev,
                  { volume_ml: 200, price_inr: 9500, sku: "", stock_quantity: 5, is_available: true },
                ])
              }
              className="border border-[#35134F] px-3 py-1.5 text-[10px] uppercase tracking-wider text-[#35134F]"
            >
              + Add Volume
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {volumes.map((v, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-3 border border-[#C5A46D]/35 p-3 sm:grid-cols-5">
                <div>
                  <label className="block text-[10px] uppercase text-[#5C5363]">Volume (ml)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={v.volume_ml}
                    onChange={(e) => {
                      const next = [...volumes];
                      next[idx].volume_ml = Number(e.target.value);
                      setVolumes(next);
                    }}
                    className="mt-1 w-full border border-[#C5A46D] px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#5C5363]">Price (INR)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={v.price_inr}
                    onChange={(e) => {
                      const next = [...volumes];
                      next[idx].price_inr = Number(e.target.value);
                      setVolumes(next);
                    }}
                    className="mt-1 w-full border border-[#C5A46D] px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#5C5363]">Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={v.stock_quantity}
                    onChange={(e) => {
                      const next = [...volumes];
                      next[idx].stock_quantity = Number(e.target.value);
                      setVolumes(next);
                    }}
                    className="mt-1 w-full border border-[#C5A46D] px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase text-[#5C5363]">SKU (optional)</label>
                  <input
                    type="text"
                    value={v.sku}
                    onChange={(e) => {
                      const next = [...volumes];
                      next[idx].sku = e.target.value;
                      setVolumes(next);
                    }}
                    placeholder="Auto-generated"
                    className="mt-1 w-full border border-[#C5A46D] px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="flex items-end justify-between">
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={v.is_available}
                      onChange={(e) => {
                        const next = [...volumes];
                        next[idx].is_available = e.target.checked;
                        setVolumes(next);
                      }}
                    />
                    Active
                  </label>
                  {volumes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setVolumes((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[11px] text-[#8A2C2C] underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p className="border border-[#8A2C2C] bg-[#FFFDF8] p-3 text-xs text-[#8A2C2C]">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="border border-[#35134F] bg-[#35134F] px-8 py-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#FFFDF8] disabled:opacity-50"
        >
          {submitting ? "Creating Perfume..." : "Save Perfume to Catalogue"}
        </button>
      </form>
    </div>
  );
}
