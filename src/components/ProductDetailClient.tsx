"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "./CartProvider";
import { ProductCard } from "./ProductCard";
import type { Product } from "@/lib/types";

interface ServiceabilityResponse {
  configured: boolean;
  serviceable: boolean;
  pinCode: string;
  city?: string;
  state?: string;
  estimatedDays?: string;
  shippingFeeInr?: number;
  message: string;
}

export function ProductDetailClient({
  product,
  related,
  standardDeliveryFeeInr,
  freeShippingThresholdInr,
}: {
  product: Product;
  related: Product[];
  standardDeliveryFeeInr: number;
  freeShippingThresholdInr: number;
}) {
  const availableVols = product.volumes.filter((v) => v.is_available && v.stock_quantity > 0);
  const defaultVol = availableVols[0] ?? product.volumes[0] ?? null;

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [selectedVolId, setSelectedVolId] = useState(defaultVol?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState<"bag" | "buy" | null>(null);
  const [bagNotice, setBagNotice] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const [pinCode, setPinCode] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [pinResult, setPinResult] = useState<ServiceabilityResponse | null>(null);

  const { addToCart } = useCart();
  const router = useRouter();

  const selectedVol = product.volumes.find((v) => v.id === selectedVolId) ?? defaultVol;
  const inStock = Boolean(selectedVol && selectedVol.is_available && selectedVol.stock_quantity > 0);
  const maxQty = selectedVol ? Math.max(1, Math.min(20, selectedVol.stock_quantity)) : 1;

  const images =
    product.images.length > 0
      ? product.images
      : [
          {
            id: "default",
            image_url: "/images/royal-oud-signature.jpg",
            alt_text: product.name,
          },
        ];

  const handleSelectVolume = (volId: string) => {
    setSelectedVolId(volId);
    setQuantity(1);
    setBagNotice(null);
  };

  const handleAdd = async (goCheckout: boolean) => {
    if (!selectedVol || !inStock) return;
    setBusy(goCheckout ? "buy" : "bag");
    setBagNotice(null);
    try {
      await addToCart(product.id, selectedVol.id, quantity);
      if (goCheckout) {
        router.push("/checkout");
      } else {
        setBagNotice({
          type: "ok",
          msg: `Added ${quantity} × ${product.name} (${selectedVol.volume_label}) to your shopping bag.`,
        });
      }
    } catch (err) {
      setBagNotice({
        type: "err",
        msg: err instanceof Error ? err.message : "Could not add to bag.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleCheckPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinLoading(true);
    try {
      const res = await fetch("/api/delivery/serviceability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinCode: pinCode.trim() }),
      });
      const data = (await res.json()) as ServiceabilityResponse;
      setPinResult(data);
    } catch {
      setPinResult({
        configured: false,
        serviceable: false,
        pinCode,
        message: "Unable to check PIN code serviceability right now.",
      });
    } finally {
      setPinLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8 lg:py-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-xs text-[#5C5363]">
        <Link href="/" className="hover:text-[#35134F]">
          Home
        </Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#35134F]">
          Shop
        </Link>
        <span>/</span>
        <Link
          href={`/shop?family=${encodeURIComponent(product.fragrance_family)}`}
          className="hover:text-[#35134F]"
        >
          {product.fragrance_family}
        </Link>
        <span>/</span>
        <span className="text-[#21102F]">{product.name}</span>
      </nav>

      {/* Main Editorial Split */}
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Left: Large Gallery */}
        <div className="lg:col-span-6">
          <div className="border border-[#C5A46D]/60 bg-[#F5EBDD]">
            <img
              src={images[activeImgIdx]?.image_url ?? "/images/royal-oud-signature.jpg"}
              alt={images[activeImgIdx]?.alt_text || product.name}
              className="aspect-[3/4] w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  className={`border ${
                    idx === activeImgIdx ? "border-[#35134F] ring-1 ring-[#35134F]" : "border-[#C5A46D]/40"
                  } bg-[#F5EBDD]`}
                >
                  <img
                    src={img.image_url}
                    alt={img.alt_text || `${product.name} view ${idx + 1}`}
                    className="aspect-[3/4] w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Fragrance Dossier & Purchase Controls */}
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.24em] text-[#C5A46D]">
            <span>{product.brand}</span>
            <span>·</span>
            <span>{product.fragrance_family}</span>
            <span>·</span>
            <span>{product.concentration}</span>
          </div>

          <h1 className="mt-3 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
            {product.name}
          </h1>

          <p className="mt-4 text-base leading-relaxed text-[#211C24]/90">
            {product.short_description}
          </p>

          {/* Dynamic Selected Volume Price & Stock */}
          <div className="mt-6 flex flex-wrap items-baseline justify-between border-y border-[#C5A46D]/40 py-4">
            <div>
              <span className="block text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                Selected Volume Price ({selectedVol?.volume_label ?? "—"})
              </span>
              <span className="font-serif-editorial text-4xl font-semibold text-[#21102F]">
                {selectedVol ? `₹${Number(selectedVol.price_inr).toLocaleString("en-IN")}` : "—"}
              </span>
            </div>
            <div className="text-right">
              <span
                className={`inline-block border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] ${
                  inStock
                    ? "border-[#35134F] bg-[#35134F]/5 text-[#35134F]"
                    : "border-[#8A2C2C] bg-[#8A2C2C]/5 text-[#8A2C2C]"
                }`}
              >
                {inStock ? `In Stock (${selectedVol?.stock_quantity} available)` : "Out of Stock"}
              </span>
              {selectedVol && (
                <p className="mt-1 text-[11px] text-[#5C5363]">SKU: {selectedVol.sku}</p>
              )}
            </div>
          </div>

          {/* Volume Selector Buttons */}
          <div className="mt-6">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#35134F]">
              1. Select Bottle Volume (Required)
            </p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {product.volumes.map((vol) => {
                const available = vol.is_available && vol.stock_quantity > 0;
                const active = selectedVol?.id === vol.id;
                return (
                  <button
                    key={vol.id}
                    type="button"
                    onClick={() => handleSelectVolume(vol.id)}
                    className={`border px-4 py-3 text-left transition-colors ${
                      active
                        ? "border-[#35134F] bg-[#35134F] text-[#FFFDF8]"
                        : available
                          ? "border-[#C5A46D] bg-[#FFFDF8] text-[#21102F] hover:border-[#35134F]"
                          : "border-[#C5A46D]/35 bg-[#F5EBDD]/60 text-[#5C5363] opacity-70"
                    }`}
                  >
                    <p className="text-sm font-semibold">{vol.volume_label}</p>
                    <p className={`mt-0.5 text-xs ${active ? "text-[#C5A46D]" : "text-[#5C5363]"}`}>
                      ₹{Number(vol.price_inr).toLocaleString("en-IN")}
                    </p>
                    {!available && (
                      <p className="mt-0.5 text-[10px] uppercase tracking-wider text-[#8A2C2C]">
                        Unavailable
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Primary Action Buttons */}
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.24em] text-[#35134F]">
                2. Quantity
              </label>
              <div className="mt-2 flex h-12 w-36 items-center border border-[#35134F] bg-[#FFFDF8]">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={!inStock || quantity <= 1}
                  aria-label="Decrease quantity"
                  className="h-full w-11 border-r border-[#C5A46D]/40 text-base text-[#21102F] hover:bg-[#F5EBDD] disabled:opacity-40"
                >
                  −
                </button>
                <span className="flex-1 text-center text-sm font-medium">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  disabled={!inStock || quantity >= maxQty}
                  aria-label="Increase quantity"
                  className="h-full w-11 border-l border-[#C5A46D]/40 text-base text-[#21102F] hover:bg-[#F5EBDD] disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={!inStock || busy !== null}
                onClick={() => handleAdd(false)}
                className="h-12 border border-[#35134F] bg-[#FFFDF8] px-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#35134F] transition-colors hover:bg-[#35134F] hover:text-[#FFFDF8] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {busy === "bag" ? "Adding..." : "Add to Bag"}
              </button>
              <button
                type="button"
                disabled={!inStock || busy !== null}
                onClick={() => handleAdd(true)}
                className="h-12 border border-[#35134F] bg-[#35134F] px-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#FFFDF8] transition-colors hover:bg-[#21102F] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {busy === "buy" ? "Proceeding..." : "Buy Now"}
              </button>
            </div>
          </div>

          {bagNotice && (
            <div
              className={`mt-4 flex items-center justify-between border px-4 py-3 text-xs ${
                bagNotice.type === "ok"
                  ? "border-[#C5A46D] bg-[#F5EBDD] text-[#21102F]"
                  : "border-[#8A2C2C] bg-[#FFFDF8] text-[#8A2C2C]"
              }`}
            >
              <span>{bagNotice.msg}</span>
              {bagNotice.type === "ok" && (
                <Link
                  href="/bag"
                  className="ml-4 font-semibold uppercase tracking-[0.18em] text-[#35134F] underline"
                >
                  View Bag
                </Link>
              )}
            </div>
          )}

          {/* Refined Volume-Price Table */}
          <div className="mt-8">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#35134F]">
              Volume &amp; Pricing Schedule
            </h2>
            <div className="mt-3 overflow-x-auto border border-[#C5A46D]/60">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#C5A46D]/50 bg-[#F5EBDD] text-[10px] uppercase tracking-[0.2em] text-[#21102F]">
                  <tr>
                    <th className="px-4 py-3">Volume</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Availability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C5A46D]/30 bg-[#FFFDF8]">
                  {product.volumes.map((v) => {
                    const avail = v.is_available && v.stock_quantity > 0;
                    const active = selectedVol?.id === v.id;
                    return (
                      <tr
                        key={v.id}
                        onClick={() => handleSelectVolume(v.id)}
                        className={`cursor-pointer transition-colors ${
                          active ? "bg-[#35134F]/5 font-medium" : "hover:bg-[#F5EBDD]/40"
                        }`}
                      >
                        <td className="px-4 py-3 text-[#21102F]">{v.volume_label}</td>
                        <td className="px-4 py-3 font-semibold text-[#21102F]">
                          ₹{Number(v.price_inr).toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-[#5C5363]">{v.sku}</td>
                        <td className="px-4 py-3">
                          <span className={avail ? "text-[#35134F]" : "text-[#8A2C2C]"}>
                            {avail ? `Available (${v.stock_quantity})` : "Out of Stock"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Full Description & Olfactory Pyramid */}
          <div className="mt-8 border-t border-[#C5A46D]/40 pt-7">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#35134F]">
              Composition Notes
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#211C24]/90">{product.description}</p>

            <div className="mt-6 grid grid-cols-1 gap-4 border border-[#C5A46D]/45 bg-[#F5EBDD]/55 p-5 sm:grid-cols-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">Top Notes</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#21102F]">
                  {product.top_notes.join(", ") || "—"}
                </p>
              </div>
              <div className="border-t border-[#C5A46D]/30 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">Heart Notes</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#21102F]">
                  {product.heart_notes.join(", ") || "—"}
                </p>
              </div>
              <div className="border-t border-[#C5A46D]/30 pt-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">Base Notes</p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#21102F]">
                  {product.base_notes.join(", ") || "—"}
                </p>
              </div>
            </div>
          </div>

          {/* Delhivery PIN Code Checker */}
          <div className="mt-8 border border-[#C5A46D]/55 bg-[#FFFDF8] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#35134F]">
                Delivery PIN Code Checker (Delhivery)
              </h2>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#5C5363]">
                Complimentary above ₹{freeShippingThresholdInr.toLocaleString("en-IN")}
              </span>
            </div>

            <form onSubmit={handleCheckPin} className="mt-3 flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="Enter 6-digit PIN code (e.g. 400050)"
                className="flex-1 border border-[#C5A46D]/60 bg-[#FFFDF8] px-3.5 py-2.5 text-xs text-[#211C24] focus:border-[#35134F] focus:outline-none"
              />
              <button
                type="submit"
                disabled={pinLoading || pinCode.length !== 6}
                className="border border-[#35134F] bg-[#35134F] px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#FFFDF8] hover:bg-[#21102F] disabled:opacity-50"
              >
                {pinLoading ? "Checking..." : "Check"}
              </button>
            </form>

            {pinResult ? (
              <div
                className={`mt-3 border px-3.5 py-2.5 text-xs ${
                  pinResult.serviceable
                    ? "border-[#35134F]/40 bg-[#F5EBDD] text-[#21102F]"
                    : "border-[#C5A46D] bg-[#F5EBDD]/50 text-[#5C5363]"
                }`}
              >
                <p>{pinResult.message}</p>
                {pinResult.estimatedDays && (
                  <p className="mt-1 font-medium text-[#35134F]">
                    Estimated delivery: {pinResult.estimatedDays} · Standard dispatch fee: ₹
                    {(pinResult.shippingFeeInr ?? standardDeliveryFeeInr).toLocaleString("en-IN")}
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-2.5 text-[11px] text-[#5C5363]">
                Standard shipping ₹{standardDeliveryFeeInr.toLocaleString("en-IN")} via official
                Delhivery courier partner. Insured fragile glass packaging included.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Related Perfumes */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-[#C5A46D]/40 pt-14">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
            Complementary Compositions
          </p>
          <h2 className="mt-2 font-serif-editorial text-3xl font-medium text-[#21102F] sm:text-4xl">
            Related Fragrances
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
