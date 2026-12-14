"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import type { StoreSettings } from "@/lib/types";

type PublicStore = Omit<StoreSettings, "verified_owner_mobile" | "verified_owner_email">;

export function Footer({ initialStore }: { initialStore?: PublicStore }) {
  const [store, setStore] = useState<PublicStore | null>(initialStore ?? null);

  useEffect(() => {
    if (initialStore) return;
    fetch("/api/store")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { store?: PublicStore } | null) => {
        if (d?.store) setStore(d.store);
      })
      .catch(() => {});
  }, [initialStore]);

  return (
    <footer className="border-t border-[#C5A46D]/40 bg-[#21102F] text-[#F5EBDD]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand Identity */}
          <div className="lg:col-span-4">
            <BrandLogo tone="light" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#F5EBDD]/80">
              ONE MAN SHOW PERFUMES is an independent luxury fragrance house dedicated to
              architectural scent compositions, high-concentration extraits, and timeless personal
              signatures.
            </p>
            <div className="mt-6 flex flex-wrap gap-4 text-xs uppercase tracking-[0.2em] text-[#C5A46D]">
              {store?.instagram_url && (
                <a
                  href={store.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="border-b border-transparent pb-0.5 hover:border-[#C5A46D]"
                >
                  Instagram
                </a>
              )}
              {store?.facebook_url && (
                <a
                  href={store.facebook_url}
                  target="_blank"
                  rel="noreferrer"
                  className="border-b border-transparent pb-0.5 hover:border-[#C5A46D]"
                >
                  Facebook
                </a>
              )}
              {store?.twitter_url && (
                <a
                  href={store.twitter_url}
                  target="_blank"
                  rel="noreferrer"
                  className="border-b border-transparent pb-0.5 hover:border-[#C5A46D]"
                >
                  X / Journal
                </a>
              )}
            </div>
          </div>

          {/* Column 2: Customer Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-[#C5A46D]">
              Clientèle
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-[#F5EBDD]/85">
              <li>
                <Link href="/shop" className="hover:text-[#C5A46D]">
                  Shop
                </Link>
              </li>
              <li>
                <Link href="/shop?bestSeller=true" className="hover:text-[#C5A46D]">
                  Best Sellers
                </Link>
              </li>
              <li>
                <Link href="/shop?newArrival=true" className="hover:text-[#C5A46D]">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#C5A46D]">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-[#C5A46D]">
                  Track Order
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Policies */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-[#C5A46D]">
              Maison Policies
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-[#F5EBDD]/85">
              <li>
                <Link href="/policies/privacy" className="hover:text-[#C5A46D]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/terms" className="hover:text-[#C5A46D]">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link href="/policies/shipping" className="hover:text-[#C5A46D]">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/returns" className="hover:text-[#C5A46D]">
                  Return and Refund Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Store Information */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.24em] text-[#C5A46D]">
              Boutique & Concierge
            </h3>
            <div className="mt-5 space-y-3 text-sm leading-relaxed text-[#F5EBDD]/85">
              <p>
                {store?.business_address || "Suite 14, Heritage Arcade, Linking Road, Bandra West"}
                <br />
                {store ? `${store.city}, ${store.state} — ${store.pin_code}` : "Mumbai, Maharashtra — 400050"}
              </p>
              <p>
                Tel:{" "}
                <a
                  href={`tel:${(store?.contact_mobile || "+919820000100").replace(/\s+/g, "")}`}
                  className="hover:text-[#C5A46D]"
                >
                  {store?.contact_mobile || "+91 98200 00100"}
                </a>
              </p>
              <p>
                Email:{" "}
                <a
                  href={`mailto:${store?.contact_email || "concierge@onemanshowperfumes.com"}`}
                  className="hover:text-[#C5A46D] break-all"
                >
                  {store?.contact_email || "concierge@onemanshowperfumes.com"}
                </a>
              </p>
              <p className="text-xs text-[#F5EBDD]/65">
                {store?.business_hours || "Monday – Saturday, 10:00 AM – 7:30 PM IST"}
              </p>
            </div>
          </div>
        </div>

        {/* Absolute Bottom Bar */}
        <div className="mt-14 flex flex-col gap-4 border-t border-[#C5A46D]/25 pt-6 text-xs text-[#F5EBDD]/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              &copy; {new Date().getFullYear()} ONE MAN SHOW PERFUMES. All rights reserved.
            </span>
            <span className="text-[#C5A46D]/40">|</span>
            <Link
              href="/admin/login"
              className="text-[11px] tracking-[0.14em] text-[#F5EBDD]/45 transition-colors hover:text-[#C5A46D]"
            >
              Admin Login
            </Link>
          </div>
          <div className="text-[10px] tracking-[0.18em] text-[#F5EBDD]/40 sm:text-right">
            Created by YAZQAS
          </div>
        </div>
      </div>
    </footer>
  );
}
