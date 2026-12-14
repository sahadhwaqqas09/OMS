"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { FragranceFamily, Product } from "@/lib/types";

const MOODS = [
  {
    id: "commanding",
    label: "Evening Authority",
    detail: "Smoky woods, aged resin, and enduring depth.",
    families: ["Woody", "Oriental"] as FragranceFamily[],
  },
  {
    id: "warm",
    label: "Quiet Opulence",
    detail: "Golden amber, saffron, and spiced velvet.",
    families: ["Amber", "Gourmand"] as FragranceFamily[],
  },
  {
    id: "crisp",
    label: "Architectural Freshness",
    detail: "Mineral sea spray, bergamot, and silver herbs.",
    families: ["Aquatic", "Fresh", "Citrus"] as FragranceFamily[],
  },
  {
    id: "refined",
    label: "Poetic & Botanical",
    detail: "Florentine iris, dark rose, and cashmere woods.",
    families: ["Floral", "Oriental"] as FragranceFamily[],
  },
];

const BUDGET_TIERS = [
  { id: "all", label: "All Price Tiers", max: Infinity },
  { id: "entry", label: "From ₹2,000 – ₹3,500", max: 3500 },
  { id: "mid", label: "Up to ₹5,000", max: 5000 },
  { id: "reserve", label: "Full Reserve Collection", max: Infinity },
];

export function SignatureScentFinder({ products }: { products: Product[] }) {
  const [selectedMood, setSelectedMood] = useState<string>("commanding");
  const [selectedFamily, setSelectedFamily] = useState<string>("All");
  const [budgetTier, setBudgetTier] = useState<string>("all");
  const [inStockOnly, setInStockOnly] = useState<boolean>(true);

  const activeMood = MOODS.find((m) => m.id === selectedMood) ?? MOODS[0];
  const activeBudget = BUDGET_TIERS.find((b) => b.id === budgetTier) ?? BUDGET_TIERS[0];

  const matches = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedFamily !== "All") {
          if (p.fragrance_family !== selectedFamily) return false;
        } else {
          if (!activeMood.families.includes(p.fragrance_family)) return false;
        }
        if (inStockOnly && !p.volumes.some((v) => v.is_available && v.stock_quantity > 0)) {
          return false;
        }
        if (activeBudget.max < Infinity) {
          const minPrice = Math.min(...p.volumes.map((v) => Number(v.price_inr)));
          if (minPrice > activeBudget.max) return false;
        }
        return true;
      })
      .slice(0, 3);
  }, [products, selectedFamily, activeMood, inStockOnly, activeBudget]);

  return (
    <section className="border-y border-[#C5A46D]/40 bg-[#21102F] py-20 text-[#F5EBDD]">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left Controls */}
          <div className="lg:col-span-5">
            <p className="text-[11px] uppercase tracking-[0.32em] text-[#C5A46D]">
              Interactive Consultation
            </p>
            <h2 className="mt-3 font-serif-editorial text-4xl font-medium tracking-tight text-[#FFFDF8] sm:text-5xl">
              Find Your Signature Scent
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#F5EBDD]/80">
              Select your preferred olfactory temperament, fragrance family, and volume threshold to
              surface the ONE MAN SHOW PERFUMES compositions tailored to your presence.
            </p>

            {/* Step 1: Temperament */}
            <div className="mt-8">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#C5A46D]">
                01 / Atmosphere & Presence
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedMood(m.id);
                      setSelectedFamily("All");
                    }}
                    className={`border p-3.5 text-left transition-colors ${
                      selectedMood === m.id && selectedFamily === "All"
                        ? "border-[#C5A46D] bg-[#35134F] text-[#FFFDF8]"
                        : "border-[#C5A46D]/30 bg-[#21102F] text-[#F5EBDD]/80 hover:border-[#C5A46D]"
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C5A46D]">
                      {m.label}
                    </p>
                    <p className="mt-1 text-[11px] text-[#F5EBDD]/75">{m.detail}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Family & Price */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.24em] text-[#C5A46D]">
                  02 / Family Override
                </label>
                <select
                  value={selectedFamily}
                  onChange={(e) => setSelectedFamily(e.target.value)}
                  className="mt-2 w-full border border-[#C5A46D]/45 bg-[#35134F] px-3 py-2.5 text-xs uppercase tracking-wider text-[#FFFDF8] focus:border-[#C5A46D] focus:outline-none"
                >
                  <option value="All">Match Atmosphere</option>
                  <option value="Woody">Woody</option>
                  <option value="Fresh">Fresh</option>
                  <option value="Aquatic">Aquatic</option>
                  <option value="Oriental">Oriental</option>
                  <option value="Floral">Floral</option>
                  <option value="Citrus">Citrus</option>
                  <option value="Amber">Amber</option>
                  <option value="Gourmand">Gourmand</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-[0.24em] text-[#C5A46D]">
                  03 / Price Preference
                </label>
                <select
                  value={budgetTier}
                  onChange={(e) => setBudgetTier(e.target.value)}
                  className="mt-2 w-full border border-[#C5A46D]/45 bg-[#35134F] px-3 py-2.5 text-xs uppercase tracking-wider text-[#FFFDF8] focus:border-[#C5A46D] focus:outline-none"
                >
                  {BUDGET_TIERS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <label className="mt-5 inline-flex cursor-pointer items-center gap-2.5 text-xs text-[#F5EBDD]/80">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="h-4 w-4 accent-[#C5A46D]"
              />
              <span>Show immediately available compositions only</span>
            </label>
          </div>

          {/* Right Curated Recommendations */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#C5A46D]/30 pb-3">
              <span className="text-[11px] uppercase tracking-[0.26em] text-[#C5A46D]">
                Recommended Formulations ({matches.length})
              </span>
              <Link
                href="/fragrance-discovery"
                className="text-xs uppercase tracking-[0.2em] text-[#F5EBDD] underline decoration-[#C5A46D] underline-offset-4 hover:text-[#C5A46D]"
              >
                Full Discovery Atelier
              </Link>
            </div>

            {matches.length === 0 ? (
              <div className="mt-6 border border-[#C5A46D]/30 bg-[#35134F]/40 p-10 text-center">
                <p className="font-serif-editorial text-2xl text-[#FFFDF8]">
                  No exact match for this filter combination.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFamily("All");
                    setBudgetTier("all");
                    setInStockOnly(false);
                  }}
                  className="mt-4 border border-[#C5A46D] px-5 py-2 text-xs uppercase tracking-[0.2em] text-[#C5A46D] hover:bg-[#C5A46D] hover:text-[#21102F]"
                >
                  Reset Consultation
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
                {matches.map((p) => {
                  const minVol = p.volumes[0];
                  return (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      className="group flex flex-col border border-[#C5A46D]/35 bg-[#35134F]/45 transition-colors hover:border-[#C5A46D]"
                    >
                      <div className="aspect-[3/4] w-full overflow-hidden border-b border-[#C5A46D]/25 bg-[#F5EBDD]">
                        <img
                          src={p.images[0]?.image_url ?? "/images/royal-oud-signature.jpg"}
                          alt={p.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                            {p.fragrance_family}
                          </span>
                          <h3 className="mt-1 font-serif-editorial text-xl text-[#FFFDF8]">
                            {p.name}
                          </h3>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-[#F5EBDD]/75">
                            {p.top_notes.slice(0, 2).join(" • ")}
                          </p>
                        </div>
                        <div className="mt-4 flex items-center justify-between border-t border-[#C5A46D]/25 pt-3 text-xs">
                          <span className="text-[#C5A46D]">
                            {minVol
                              ? `From ₹${Number(minVol.price_inr).toLocaleString("en-IN")}`
                              : "View"}
                          </span>
                          <span className="uppercase tracking-[0.16em] text-[#F5EBDD] group-hover:text-[#C5A46D]">
                            Explore
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
