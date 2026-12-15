"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { CouponPanel } from "@/components/CouponPanel";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import type { Product } from "@/lib/types";

export default function ShoppingBagPage() {
  const { cart, loading, updateCartItem, removeItem } = useCart();
  const [productsMap, setProductsMap] = useState<Record<string, Product>>({});
  const [volErr, setVolErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { products?: Product[] } | null) => {
        if (!d?.products) return;
        const map: Record<string, Product> = {};
        d.products.forEach((p) => {
          map[p.id] = p;
        });
        setProductsMap(map);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-8 lg:py-16">
        <div className="border-b border-[#C5A46D]/40 pb-6">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
            ONE MAN SHOW PERFUMES
          </p>
          <h1 className="mt-2 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
            Shopping Bag
          </h1>
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-[#5C5363]">Loading your shopping bag...</div>
        ) : !cart || cart.items.length === 0 ? (
          <div className="mt-10 border border-[#C5A46D]/50 bg-[#F5EBDD]/40 p-14 text-center">
            <h2 className="font-serif-editorial text-3xl text-[#21102F]">
              Your shopping bag is currently empty.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#5C5363]">
              Explore our curated extraits de parfum and select your preferred crystal flacon
              volume.
            </p>
            <Link
              href="/shop"
              className="mt-7 inline-block border border-[#35134F] bg-[#35134F] px-8 py-4 text-xs uppercase tracking-[0.22em] text-[#FFFDF8] hover:bg-[#21102F]"
            >
              Explore Collection
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Items */}
            <div className="space-y-4 lg:col-span-8">
              {cart.items.map((item) => {
                const product = productsMap[item.product_id];
                const volumes = product?.volumes ?? [];
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-5 border border-[#C5A46D]/50 bg-[#FFFDF8] p-5 sm:flex-row sm:items-center"
                  >
                    <Link
                      href={`/products/${item.product_slug}`}
                      className="h-32 w-24 shrink-0 border border-[#C5A46D]/40 bg-[#F5EBDD]"
                    >
                      <img
                        src={item.product_image}
                        alt={item.product_name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                          {item.product_brand} · SKU {item.sku}
                        </p>
                        <Link href={`/products/${item.product_slug}`}>
                          <h2 className="mt-1 font-serif-editorial text-2xl text-[#21102F] hover:text-[#35134F]">
                            {item.product_name}
                          </h2>
                        </Link>
                        <p className="mt-1 text-xs text-[#5C5363]">
                          Unit Price: ₹{Number(item.unit_price_inr).toLocaleString("en-IN")}
                        </p>

                        {/* Change Volume & Quantity */}
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          {volumes.length > 0 && (
                            <select
                              aria-label={`Select volume for ${item.product_name}`}
                              value={item.volume_id}
                              disabled={busyId === item.id}
                              onChange={async (e) => {
                                setBusyId(item.id);
                                setVolErr(null);
                                try {
                                  await updateCartItem(item.id, { volume_id: e.target.value });
                                } catch (err) {
                                  setVolErr(err instanceof Error ? err.message : "Could not change volume.");
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="border border-[#C5A46D]/70 bg-[#FFFDF8] px-3 py-1.5 text-xs text-[#21102F]"
                            >
                              {volumes.map((v) => (
                                <option
                                  key={v.id}
                                  value={v.id}
                                  disabled={!v.is_available || v.stock_quantity < 1}
                                >
                                  {v.volume_label} — ₹{Number(v.price_inr).toLocaleString("en-IN")}
                                  {!v.is_available || v.stock_quantity < 1 ? " (Out of Stock)" : ""}
                                </option>
                              ))}
                            </select>
                          )}

                          <div className="flex h-9 w-28 items-center border border-[#35134F]">
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={async () => {
                                setBusyId(item.id);
                                try {
                                  await updateCartItem(item.id, { quantity: item.quantity - 1 });
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="h-full w-9 border-r border-[#C5A46D]/40 text-sm hover:bg-[#F5EBDD]"
                            >
                              −
                            </button>
                            <span className="flex-1 text-center text-xs font-medium">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={busyId === item.id || item.quantity >= item.stock_quantity}
                              onClick={async () => {
                                setBusyId(item.id);
                                try {
                                  await updateCartItem(item.id, { quantity: item.quantity + 1 });
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="h-full w-9 border-l border-[#C5A46D]/40 text-sm hover:bg-[#F5EBDD] disabled:opacity-40"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-6 sm:flex-col sm:items-end">
                        <span className="font-serif-editorial text-2xl font-semibold text-[#21102F]">
                          ₹{Number(item.line_total_inr).toLocaleString("en-IN")}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            setBusyId(item.id);
                            try {
                              await removeItem(item.id);
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#8A2C2C] hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="pt-2">
                <Link
                  href="/shop"
                  className="inline-block border border-[#35134F] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>

            {/* Order Summary & Privilege Coupons */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="border border-[#C5A46D] bg-[#F5EBDD]/60 p-6">
                <h2 className="border-b border-[#C5A46D]/40 pb-3 text-xs font-semibold uppercase tracking-[0.26em] text-[#35134F]">
                  Order Summary
                </h2>

                {volErr && (
                  <p className="mt-3 border border-[#8A2C2C] bg-[#FFFDF8] p-2.5 text-xs text-[#8A2C2C]">
                    {volErr}
                  </p>
                )}

                <CouponPanel />

                <dl className="mt-6 space-y-3 border-t border-[#C5A46D]/40 pt-5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[#5C5363]">Subtotal</dt>
                    <dd className="font-medium text-[#21102F]">
                      ₹{cart.subtotal_inr.toLocaleString("en-IN")}
                    </dd>
                  </div>
                  {cart.discount_amount_inr > 0 && (
                    <div className="flex justify-between text-[#35134F]">
                      <dt>Discount ({cart.discount_code})</dt>
                      <dd>− ₹{cart.discount_amount_inr.toLocaleString("en-IN")}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-[#5C5363]">Delivery (Delhivery)</dt>
                    <dd className="font-medium text-[#21102F]">
                      {cart.delivery_fee_inr === 0
                        ? "Complimentary"
                        : `₹${cart.delivery_fee_inr.toLocaleString("en-IN")}`}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-[#C5A46D] pt-4 text-base font-semibold text-[#21102F]">
                    <dt>Final Payable Amount</dt>
                    <dd className="font-serif-editorial text-2xl">
                      ₹{cart.total_amount_inr.toLocaleString("en-IN")}
                    </dd>
                  </div>
                </dl>

                {cart.delivery_fee_inr > 0 && (
                  <p className="mt-3 text-[11px] text-[#5C5363]">
                    Complimentary insured delivery on orders above ₹
                    {cart.free_shipping_threshold_inr.toLocaleString("en-IN")}.
                  </p>
                )}

                <Link
                  href="/checkout"
                  className="mt-6 block w-full border border-[#35134F] bg-[#35134F] py-4 text-center text-xs font-semibold uppercase tracking-[0.22em] text-[#FFFDF8] transition-colors hover:bg-[#21102F]"
                >
                  Proceed to Checkout
                </Link>
              </div>
            </aside>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
