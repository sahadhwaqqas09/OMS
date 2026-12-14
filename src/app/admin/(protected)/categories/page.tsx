"use client";

import React, { useEffect, useState } from "react";
import { FRAGRANCE_FAMILIES, type ProductCategory } from "@/lib/types";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [family, setFamily] = useState<string>("Woody");
  const [description, setDescription] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch("/api/admin/categories", { cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { categories: ProductCategory[] };
      setCategories(d.categories);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        fragrance_family: family,
        description,
      }),
    });
    if (res.ok) {
      setName("");
      setSlug("");
      setDescription("");
      setMsg("Category created.");
      await load();
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#C5A46D]/40 pb-5">
        <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">Taxonomy</p>
        <h1 className="mt-1 font-serif-editorial text-3xl text-[#21102F]">Categories</h1>
      </div>

      <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 border border-[#C5A46D]/50 bg-[#FFFDF8] p-6 sm:grid-cols-4">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
          }}
          placeholder="Category Name"
          className="border border-[#C5A46D] px-3 py-2 text-xs"
        />
        <input
          type="text"
          required
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="slug"
          className="border border-[#C5A46D] px-3 py-2 text-xs"
        />
        <select
          value={family}
          onChange={(e) => setFamily(e.target.value)}
          className="border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs"
        >
          {FRAGRANCE_FAMILIES.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="border border-[#35134F] bg-[#35134F] px-4 py-2 text-xs uppercase tracking-[0.2em] text-[#FFFDF8]"
        >
          Add Category
        </button>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description..."
          className="border border-[#C5A46D] px-3 py-2 text-xs sm:col-span-4"
        />
      </form>

      {msg && <p className="border border-[#35134F] bg-[#F5EBDD] p-3 text-xs">{msg}</p>}

      <div className="overflow-x-auto border border-[#C5A46D]/50 bg-[#FFFDF8]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.2em]">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Family</th>
              <th className="px-4 py-3">Description</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#C5A46D]/25">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-medium text-[#21102F]">{c.name}</td>
                <td className="px-4 py-3 text-[#5C5363]">{c.slug}</td>
                <td className="px-4 py-3">{c.fragrance_family || "—"}</td>
                <td className="px-4 py-3 text-[#5C5363]">{c.description || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="border border-[#8A2C2C] px-3 py-1 text-[10px] uppercase text-[#8A2C2C]"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
