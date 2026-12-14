import React from "react";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { getProductBySlug, getPublicStoreSettings, listProducts } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, allProducts, store] = await Promise.all([
    getProductBySlug(slug, false),
    listProducts({ includeUnpublished: false }),
    getPublicStoreSettings(),
  ]);

  if (!product) {
    notFound();
  }

  const related = allProducts
    .filter((p) => p.id !== product.id)
    .sort((a, b) => {
      const sameA = a.fragrance_family === product.fragrance_family ? 1 : 0;
      const sameB = b.fragrance_family === product.fragrance_family ? 1 : 0;
      return sameB - sameA || b.popularity_score - a.popularity_score;
    })
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Navbar />
      <main>
        <ProductDetailClient
          product={product}
          related={related}
          standardDeliveryFeeInr={store.standard_delivery_fee_inr}
          freeShippingThresholdInr={store.free_shipping_threshold_inr}
        />
      </main>
      <Footer initialStore={store} />
    </div>
  );
}
