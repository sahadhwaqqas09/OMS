import React from "react";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ProductCard } from "@/components/ProductCard";
import { getPublicStoreSettings, listCategories, listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  const [categories, products, store] = await Promise.all([
    listCategories(),
    listProducts({ includeUnpublished: false }),
    getPublicStoreSettings(),
  ]);

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Navbar />
      <main>
        <section className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <p className="text-[11px] uppercase tracking-[0.32em] text-[#35134F]">
              ONE MAN SHOW PERFUMES
            </p>
            <h1 className="mt-3 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
              Curated Olfactory Collections
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5C5363]">
              Every chapter of ONE MAN SHOW PERFUMES is organized by raw material discipline and
              character.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-7xl space-y-20 px-4 py-14 sm:px-8">
          {categories
            .filter((c) => c.is_active)
            .map((cat) => {
              const catProducts = products.filter(
                (p) =>
                  p.category_id === cat.id ||
                  (cat.fragrance_family && p.fragrance_family === cat.fragrance_family)
              );
              if (catProducts.length === 0) return null;
              return (
                <section key={cat.id} className="border-t border-[#C5A46D]/40 pt-10">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
                        {cat.fragrance_family || "Atelier Chapter"}
                      </span>
                      <h2 className="mt-1 font-serif-editorial text-3xl text-[#21102F] sm:text-4xl">
                        {cat.name}
                      </h2>
                      {cat.description && (
                        <p className="mt-2 max-w-2xl text-sm text-[#5C5363]">{cat.description}</p>
                      )}
                    </div>
                    {cat.fragrance_family && (
                      <Link
                        href={`/shop?family=${encodeURIComponent(cat.fragrance_family)}`}
                        className="text-xs uppercase tracking-[0.2em] text-[#35134F] underline decoration-[#C5A46D] underline-offset-4"
                      >
                        Filter {cat.fragrance_family}
                      </Link>
                    )}
                  </div>
                  <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
                    {catProducts.map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                </section>
              );
            })}
        </div>
      </main>
      <Footer initialStore={store} />
    </div>
  );
}
