import React from "react";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { SignatureScentFinder } from "@/components/SignatureScentFinder";
import { getPublicStoreSettings, listProducts } from "@/lib/db";
import { FRAGRANCE_FAMILIES } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function FragranceDiscoveryPage() {
  const [products, store] = await Promise.all([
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
              Olfactory Consultation
            </p>
            <h1 className="mt-3 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
              Fragrance Discovery
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5C5363]">
              Navigate our eight signature fragrance families or use the guided scent consultation
              to locate the exact extrait tailored to your occasion.
            </p>
          </div>
        </section>

        <SignatureScentFinder products={products} />

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
          <h2 className="font-serif-editorial text-3xl text-[#21102F] sm:text-4xl">
            Index of Eight Olfactory Families
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FRAGRANCE_FAMILIES.map((family) => {
              const items = products.filter((p) => p.fragrance_family === family);
              return (
                <div key={family} className="border border-[#C5A46D]/50 bg-[#FFFDF8] p-6">
                  <h3 className="font-serif-editorial text-2xl text-[#35134F]">{family}</h3>
                  <p className="mt-1 text-xs text-[#5C5363]">
                    {items.length} {items.length === 1 ? "composition" : "compositions"}
                  </p>
                  <ul className="mt-4 space-y-2 border-t border-[#C5A46D]/30 pt-4 text-xs">
                    {items.map((p) => (
                      <li key={p.id}>
                        <Link
                          href={`/products/${p.slug}`}
                          className="text-[#21102F] hover:text-[#35134F] hover:underline"
                        >
                          {p.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/shop?family=${encodeURIComponent(family)}`}
                    className="mt-5 inline-block text-[11px] uppercase tracking-[0.2em] text-[#35134F] underline decoration-[#C5A46D]"
                  >
                    Shop {family}
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      </main>
      <Footer initialStore={store} />
    </div>
  );
}
