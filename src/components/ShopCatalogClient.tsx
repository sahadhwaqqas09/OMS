"use client";

import React, { useMemo, useState } from "react";
import { ProductCard } from "./ProductCard";
import { FRAGRANCE_FAMILIES, type Product } from "@/lib/types";

interface ShopCatalogClientProps {
  initialProducts: Product[];
  initialFilters: {
    family?: string;
    search?: string;
    bestSeller?: boolean;
    newArrival?: boolean;
  };
}

export function ShopCatalogClient({ initialProducts, initialFilters }: ShopCatalogClientProps) {
  const [family, setFamily] = useState(initialFilters.family || "All");
  const [brand, setBrand] = useState("All");
  const [volumeFilter, setVolumeFilter] = useState<string>("All");
  const [maxPrice, setMaxPrice] = useState<string>("All");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [bestSellerOnly, setBestSellerOnly] = useState(Boolean(initialFilters.bestSeller));
  const [newArrivalOnly, setNewArrivalOnly] = useState(Boolean(initialFilters.newArrival));
  const [search, setSearch] = useState(initialFilters.search || "");
  const [sort, setSort] = useState<"popularity" | "price_asc" | "price_desc" | "newest">(
    "popularity"
  );

  const brands = useMemo(() => {
    return Array.from(new Set(initialProducts.map((p) => p.brand)));
  }, [initialProducts]);

  const volumesAvailable = useMemo(() => {
    const set = new Set<number>();
    initialProducts.forEach((p) => p.volumes.forEach((v) => set.add(v.volume_ml)));
    return Array.from(set).sort((a, b) => a - b);
  }, [initialProducts]);

  const filteredProducts = useMemo(() => {
    let list = initialProducts.filter((p) => {
      if (family !== "All" && p.fragrance_family !== family) return false;
      if (brand !== "All" && p.brand !== brand) return false;
      if (volumeFilter !== "All") {
        const ml = Number(volumeFilter);
        if (!p.volumes.some((v) => v.volume_ml === ml)) return false;
      }
      if (maxPrice !== "All") {
        const limit = Number(maxPrice);
        const minP = p.volumes.length ? Math.min(...p.volumes.map((v) => Number(v.price_inr))) : Infinity;
        if (minP > limit) return false;
      }
      if (inStockOnly && !p.volumes.some((v) => v.is_available && v.stock_quantity > 0)) {
        return false;
      }
      if (bestSellerOnly && !p.is_best_seller) return false;
      if (newArrivalOnly && !p.is_new_arrival) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.short_description.toLowerCase().includes(q) ||
          p.fragrance_family.toLowerCase().includes(q) ||
          [...p.top_notes, ...p.heart_notes, ...p.base_notes].some((n) =>
            n.toLowerCase().includes(q)
          );
        if (!hit) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      const minA = a.volumes.length ? Math.min(...a.volumes.map((v) => Number(v.price_inr))) : 0;
      const minB = b.volumes.length ? Math.min(...b.volumes.map((v) => Number(v.price_inr))) : 0;
      if (sort === "price_asc") return minA - minB;
      if (sort === "price_desc") return minB - minA;
      if (sort === "newest")
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return b.popularity_score - a.popularity_score;
    });

    return list;
  }, [
    initialProducts,
    family,
    brand,
    volumeFilter,
    maxPrice,
    inStockOnly,
    bestSellerOnly,
    newArrivalOnly,
    search,
    sort,
  ]);

  const resetFilters = () => {
    setFamily("All");
    setBrand("All");
    setVolumeFilter("All");
    setMaxPrice("All");
    setInStockOnly(false);
    setBestSellerOnly(false);
    setNewArrivalOnly(false);
    setSearch("");
    setSort("popularity");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8">
      {/* Filter & Sort Panel */}
      <div className="border border-[#C5A46D]/45 bg-[#F5EBDD]/55 p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label className="block text-[10px] uppercase tracking-[0.22em] text-[#35134F]">
              Search Fragrances
            </label>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, note, or family..."
              className="mt-1.5 w-full border border-[#C5A46D]/60 bg-[#FFFDF8] px-3.5 py-2.5 text-xs text-[#211C24] focus:border-[#35134F] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.22em] text-[#35134F]">
              Fragrance Family
            </label>
            <select
              value={family}
              onChange={(e) => setFamily(e.target.value)}
              className="mt-1.5 w-full border border-[#C5A46D]/60 bg-[#FFFDF8] px-3 py-2.5 text-xs text-[#211C24] focus:border-[#35134F] focus:outline-none"
            >
              <option value="All">All Families</option>
              {FRAGRANCE_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.22em] text-[#35134F]">
              Volume
            </label>
            <select
              value={volumeFilter}
              onChange={(e) => setVolumeFilter(e.target.value)}
              className="mt-1.5 w-full border border-[#C5A46D]/60 bg-[#FFFDF8] px-3 py-2.5 text-xs text-[#211C24] focus:border-[#35134F] focus:outline-none"
            >
              <option value="All">All Volumes</option>
              {volumesAvailable.map((ml) => (
                <option key={ml} value={String(ml)}>
                  {ml} ml
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.22em] text-[#35134F]">
              Price Ceiling
            </label>
            <select
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="mt-1.5 w-full border border-[#C5A46D]/60 bg-[#FFFDF8] px-3 py-2.5 text-xs text-[#211C24] focus:border-[#35134F] focus:outline-none"
            >
              <option value="All">Any Price</option>
              <option value="2500">Starting under ₹2,500</option>
              <option value="3500">Starting under ₹3,500</option>
              <option value="5000">Starting under ₹5,000</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.22em] text-[#35134F]">
              Sort Order
            </label>
            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as "popularity" | "price_asc" | "price_desc" | "newest")
              }
              className="mt-1.5 w-full border border-[#C5A46D]/60 bg-[#FFFDF8] px-3 py-2.5 text-xs text-[#211C24] focus:border-[#35134F] focus:outline-none"
            >
              <option value="popularity">Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#C5A46D]/35 pt-4 text-xs">
          <div className="flex flex-wrap items-center gap-5">
            {brands.length > 1 && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">Brand:</span>
                <select
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="border border-[#C5A46D]/50 bg-[#FFFDF8] px-2.5 py-1 text-xs"
                >
                  <option value="All">All Brands</option>
                  {brands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-[#35134F]"
              />
              <span>In Stock Only</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={bestSellerOnly}
                onChange={(e) => setBestSellerOnly(e.target.checked)}
                className="accent-[#35134F]"
              />
              <span>Best Sellers</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={newArrivalOnly}
                onChange={(e) => setNewArrivalOnly(e.target.checked)}
                className="accent-[#35134F]"
              />
              <span>New Arrivals</span>
            </label>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-[#5C5363]">
              Showing {filteredProducts.length} of {initialProducts.length} compositions
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="border border-[#35134F] px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="mt-12 border border-[#C5A46D]/45 bg-[#FFFDF8] p-14 text-center">
          <p className="font-serif-editorial text-3xl text-[#21102F]">
            No fragrances match your current filter selection.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 border border-[#35134F] bg-[#35134F] px-7 py-3 text-xs uppercase tracking-[0.2em] text-[#FFFDF8]"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
