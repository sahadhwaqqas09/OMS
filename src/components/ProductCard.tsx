"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const availableVolumes = product.volumes.filter((v) => v.is_available && v.stock_quantity > 0);
  const initialVol = availableVolumes[0] ?? product.volumes[0] ?? null;

  const [selectedVolId, setSelectedVolId] = useState<string>(initialVol?.id ?? "");
  const [busyAction, setBusyAction] = useState<"bag" | "buy" | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const { addToCart } = useCart();
  const router = useRouter();

  const selectedVol = product.volumes.find((v) => v.id === selectedVolId) ?? initialVol;
  const primaryImage = product.images[0]?.image_url ?? "/images/royal-oud-signature.jpg";
  const inStock = Boolean(selectedVol && selectedVol.is_available && selectedVol.stock_quantity > 0);

  const handleAdd = async (goToCheckout: boolean) => {
    if (!selectedVol || !inStock) return;
    setFeedback(null);
    setBusyAction(goToCheckout ? "buy" : "bag");
    try {
      await addToCart(product.id, selectedVol.id, 1);
      if (goToCheckout) {
        router.push("/checkout");
      } else {
        setFeedback(`Added ${selectedVol.volume_label} to bag`);
        setTimeout(() => setFeedback(null), 2500);
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not add to bag.");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <article className="group flex flex-col border border-[#C5A46D]/45 bg-[#FFFDF8] transition-colors hover:border-[#35134F]">
      {/* Image */}
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-[3/4] w-full overflow-hidden border-b border-[#C5A46D]/35 bg-[#F5EBDD]"
      >
        <img
          src={primaryImage}
          alt={product.images[0]?.alt_text || `${product.name} by ${product.brand}`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          <span className="border border-[#C5A46D]/70 bg-[#21102F]/90 px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] text-[#F5EBDD]">
            {product.fragrance_family}
          </span>
          {product.is_best_seller && (
            <span className="border border-[#C5A46D] bg-[#FFFDF8]/95 px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] text-[#35134F]">
              Best Seller
            </span>
          )}
          {product.is_new_arrival && (
            <span className="border border-[#35134F] bg-[#35134F] px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] text-[#F5EBDD]">
              New Arrival
            </span>
          )}
        </div>
      </Link>

      {/* Details */}
      <div className="flex flex-1 flex-col justify-between p-3 sm:p-5">
        <div>
          <p className="hidden sm:block text-[10px] uppercase tracking-[0.24em] text-[#5C5363]">{product.brand}</p>
          <Link href={`/products/${product.slug}`} className="mt-1 sm:mt-1.5 block">
            <h3 className="font-serif-editorial text-lg sm:text-2xl font-medium leading-tight text-[#21102F] transition-colors group-hover:text-[#35134F]">
              {product.name}
            </h3>
          </Link>
          <p className="mt-1.5 sm:mt-2 line-clamp-2 text-[11px] sm:text-xs leading-relaxed text-[#5C5363]">
            {product.short_description}
          </p>

          {/* Volume Selector */}
          <div className="mt-3 sm:mt-4">
            <p className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Select Volume
            </p>
            <div className="mt-1.5 sm:mt-2 flex flex-wrap gap-1 sm:gap-1.5">
              {product.volumes.map((vol) => {
                const volAvailable = vol.is_available && vol.stock_quantity > 0;
                const isSelected = selectedVol?.id === vol.id;
                return (
                  <button
                    key={vol.id}
                    type="button"
                    onClick={() => setSelectedVolId(vol.id)}
                    className={`border px-2 py-1 sm:px-2.5 sm:py-1.5 text-[10px] sm:text-xs tracking-wider transition-colors ${
                      isSelected
                        ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                        : volAvailable
                          ? "border-[#C5A46D]/60 bg-[#FFFDF8] text-[#211C24] hover:border-[#35134F]"
                          : "border-[#C5A46D]/30 bg-[#F5EBDD]/50 text-[#5C5363] line-through opacity-65"
                    }`}
                  >
                    {vol.volume_label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Price, Stock & Actions */}
        <div className="mt-3 sm:mt-5 border-t border-[#C5A46D]/30 pt-3 sm:pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-1">
            <span className="font-serif-editorial text-lg sm:text-2xl font-semibold text-[#21102F]">
              {selectedVol ? `₹${Number(selectedVol.price_inr).toLocaleString("en-IN")}` : "—"}
            </span>
            <span
              className={`text-[9px] sm:text-[10px] uppercase tracking-[0.14em] sm:tracking-[0.18em] ${
                inStock ? "text-[#35134F]" : "text-[#8A2C2C]"
              }`}
            >
              {inStock
                ? `In Stock (${selectedVol?.stock_quantity})`
                : "Unavailable"}
            </span>
          </div>

          {feedback && (
            <p className="mt-2 border border-[#C5A46D] bg-[#F5EBDD] px-2 py-1 text-[10px] sm:text-[11px] text-[#21102F]">
              {feedback}
            </p>
          )}

          <div className="mt-2.5 sm:mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2 sm:gap-2">
            <button
              type="button"
              disabled={!inStock || busyAction !== null}
              onClick={() => handleAdd(false)}
              className="border border-[#35134F] bg-[#FFFDF8] px-2 py-2 sm:px-3 sm:py-2.5 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#35134F] transition-colors hover:bg-[#35134F] hover:text-[#FFFDF8] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busyAction === "bag" ? "Adding..." : "Add to Bag"}
            </button>
            <button
              type="button"
              disabled={!inStock || busyAction !== null}
              onClick={() => handleAdd(true)}
              className="border border-[#35134F] bg-[#35134F] px-2 py-2 sm:px-3 sm:py-2.5 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#FFFDF8] transition-colors hover:bg-[#21102F] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busyAction === "buy" ? "Wait..." : "Buy Now"}
            </button>
          </div>

          <Link
            href={`/products/${product.slug}`}
            className="mt-2.5 block text-center text-[11px] uppercase tracking-[0.2em] text-[#5C5363] underline decoration-[#C5A46D] underline-offset-4 hover:text-[#35134F]"
          >
            View Fragrance Dossier
          </Link>
        </div>
      </div>
    </article>
  );
}
