import React from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ShopCatalogClient } from "@/components/ShopCatalogClient";
import { getPublicStoreSettings, listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    family?: string;
    search?: string;
    bestSeller?: string;
    newArrival?: string;
  }>;
}) {
  const sp = await searchParams;
  const [products, store] = await Promise.all([
    listProducts({ includeUnpublished: false }),
    getPublicStoreSettings(),
  ]);

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Navbar />
      <main>
        <section className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <p className="text-[11px] uppercase tracking-[0.32em] text-[#35134F]">
              ONE MAN SHOW PERFUMES
            </p>
            <h1 className="mt-3 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
              The Fragrance Catalogue
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#5C5363]">
              Explore every small-batch composition by olfactory family, bottle volume, and
              availability. Select your preferred volume to view live stock and individual pricing.
            </p>
          </div>
        </section>

        <ShopCatalogClient
          initialProducts={products}
          initialFilters={{
            family: sp.family,
            search: sp.search,
            bestSeller: sp.bestSeller === "true",
            newArrival: sp.newArrival === "true",
          }}
        />
      </main>
      <Footer initialStore={store} />
    </div>
  );
}
