"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useCart } from "./CartProvider";

const MENU_ITEMS = [
  { label: "Home", href: "/", subtitle: "The Maison & Signature Collection" },
  { label: "Shop All", href: "/shop", subtitle: "Complete Extraits & Eaux de Parfum" },
  { label: "New Arrivals", href: "/shop?newArrival=true", subtitle: "Latest Limited Compositions" },
  { label: "Best Sellers", href: "/shop?bestSeller=true", subtitle: "Most Coveted Signatures" },
  { label: "Collections", href: "/collections", subtitle: "Curated Olfactory Chapters" },
  {
    label: "Fragrance Discovery",
    href: "/fragrance-discovery",
    subtitle: "Find Your Signature Scent",
  },
  { label: "About Us", href: "/about", subtitle: "Craftsmanship & Philosophy" },
  { label: "Contact Us", href: "/contact", subtitle: "Boutique & Private Concierge" },
  { label: "My Orders", href: "/orders", subtitle: "Track Order & Delivery Timeline" },
  { label: "Shopping Bag", href: "/bag", subtitle: "Review Selected Flacons" },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { itemCount } = useCart();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[#C5A46D]/40 bg-[#FFFDF8]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-8">
          {/* Left: Brand Logo */}
          <div className="flex items-center">
            <div className="hidden sm:block">
              <BrandLogo tone="dark" />
            </div>
            <div className="sm:hidden">
              <BrandLogo tone="dark" compact />
            </div>
          </div>

          {/* Right Controls: Search, Shopping Bag, 3-Line Hamburger Menu */}
          <div className="flex items-center gap-2 sm:gap-5">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search fragrances"
              aria-expanded={searchOpen}
              className="inline-flex h-10 w-10 items-center justify-center border border-[#C5A46D]/40 sm:border-transparent text-[#21102F] transition-colors hover:border-[#C5A46D] hover:text-[#35134F]"
            >
              <Search className="h-4.5 w-4.5" strokeWidth={1.5} />
            </button>

            <Link
              href="/bag"
              aria-label={`Shopping Bag (${itemCount} items)`}
              className="relative inline-flex h-10 items-center gap-2 border border-[#C5A46D]/50 px-2.5 sm:px-4 text-xs font-medium uppercase tracking-[0.18em] text-[#21102F] transition-colors hover:bg-[#35134F] hover:text-[#FFFDF8] hover:border-[#35134F]"
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Bag</span>
              <span className="inline-flex min-w-[1.25rem] items-center justify-center bg-[#35134F] px-1 py-0.5 text-[10px] font-semibold text-[#F5EBDD]">
                {itemCount}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              aria-controls="oms-navigation-drawer"
              className="inline-flex h-10 items-center gap-2 border border-[#21102F] bg-[#FFFDF8] px-3 text-[#21102F] transition-colors hover:bg-[#35134F] hover:text-[#FFFDF8] hover:border-[#35134F] group"
            >
              <span className="flex flex-col items-center justify-center gap-1">
                <span className="block h-[1.5px] w-4 bg-current transition-all" />
                <span className="block h-[1.5px] w-4 bg-current transition-all" />
                <span className="block h-[1.5px] w-4 bg-current transition-all" />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em]">
                Menu
              </span>
            </button>
          </div>
        </div>

        {/* Always-Visible Mobile Navigation Strip */}
        <nav
          aria-label="Mobile Quick Navigation"
          className="grid grid-cols-5 border-t border-[#C5A46D]/35 bg-[#F5EBDD] text-center text-[10px] font-medium uppercase tracking-[0.12em] text-[#21102F] sm:hidden"
        >
          <Link href="/" className="border-r border-[#C5A46D]/30 py-2.5 hover:bg-[#35134F] hover:text-[#FFFDF8]">
            Home
          </Link>
          <Link href="/shop" className="border-r border-[#C5A46D]/30 py-2.5 hover:bg-[#35134F] hover:text-[#FFFDF8]">
            Shop
          </Link>
          <Link href="/collections" className="border-r border-[#C5A46D]/30 py-2.5 hover:bg-[#35134F] hover:text-[#FFFDF8]">
            Collections
          </Link>
          <Link href="/orders" className="border-r border-[#C5A46D]/30 py-2.5 hover:bg-[#35134F] hover:text-[#FFFDF8]">
            Orders
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="py-2.5 font-semibold text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
          >
            All Menu
          </button>
        </nav>

        {/* Inline Search Drawer */}
        {searchOpen && (
          <div className="border-t border-[#C5A46D]/40 bg-[#F5EBDD] px-4 py-4 sm:px-8">
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex max-w-3xl items-stretch gap-3"
            >
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by perfume name, note (oud, saffron, iris), or family..."
                className="flex-1 border border-[#C5A46D] bg-[#FFFDF8] px-4 py-2.5 text-sm text-[#211C24] placeholder:text-[#5C5363] focus:border-[#35134F] focus:outline-none"
              />
              <button
                type="submit"
                className="border border-[#35134F] bg-[#35134F] px-6 py-2.5 text-xs font-medium uppercase tracking-[0.2em] text-[#FFFDF8] transition-colors hover:bg-[#21102F]"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="border border-[#C5A46D] bg-[#FFFDF8] px-3 text-[#21102F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Full-Screen / Full-Height Editorial Hamburger Navigation Overlay */}
      {menuOpen && (
        <div
          id="oms-navigation-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Site Navigation"
          className="fixed inset-0 z-50 flex flex-col bg-[#21102F] text-[#F5EBDD] overflow-y-auto"
        >
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between border-b border-[#C5A46D]/30 px-4 py-5 sm:px-8">
            <BrandLogo tone="light" />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-11 items-center gap-2 border border-[#C5A46D] px-4 text-xs uppercase tracking-[0.22em] text-[#F5EBDD] transition-colors hover:bg-[#C5A46D] hover:text-[#21102F]"
            >
              <span>Close</span>
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-10 px-4 py-8 sm:px-8 lg:grid-cols-12 lg:py-12">
            {/* Navigation Links */}
            <nav className="lg:col-span-8" aria-label="Main Navigation">
              <p className="mb-6 text-[11px] uppercase tracking-[0.32em] text-[#C5A46D]">
                Navigation — ONE MAN SHOW PERFUMES
              </p>
              <ul className="grid grid-cols-1 border-t border-[#C5A46D]/25 sm:grid-cols-2">
                {MENU_ITEMS.map((item, idx) => (
                  <li key={item.href} className="border-b border-[#C5A46D]/25 sm:odd:border-r">
                    <Link
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="group flex items-baseline justify-between px-3 py-5 transition-colors hover:bg-[#35134F]"
                    >
                      <div>
                        <span className="mr-3 text-[11px] text-[#C5A46D]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="font-serif-editorial text-2xl tracking-wide text-[#FFFDF8] group-hover:text-[#C5A46D]">
                          {item.label}
                        </span>
                        <p className="mt-1 pl-7 text-xs text-[#F5EBDD]/70">{item.subtitle}</p>
                      </div>
                      <span className="text-xs uppercase tracking-widest text-[#C5A46D] opacity-0 transition-opacity group-hover:opacity-100">
                        Enter
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Editorial Side Column + Mobile Search */}
            <div className="flex flex-col justify-between border border-[#C5A46D]/30 bg-[#35134F]/50 p-6 lg:col-span-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#C5A46D]">
                  Search Collection
                </p>
                <form onSubmit={handleSearchSubmit} className="mt-3 flex flex-col gap-3">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Oud, Amber, Iris, 50 ml..."
                    className="border border-[#C5A46D]/60 bg-[#21102F] px-3.5 py-2.5 text-sm text-[#FFFDF8] placeholder:text-[#F5EBDD]/50 focus:border-[#C5A46D] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="border border-[#C5A46D] bg-[#C5A46D] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#21102F] transition-colors hover:bg-[#F5EBDD]"
                  >
                    Search Fragrances
                  </button>
                </form>
              </div>

              <div className="mt-10 border-t border-[#C5A46D]/30 pt-6">
                <p className="text-[11px] uppercase tracking-[0.28em] text-[#C5A46D]">
                  The Maison Promise
                </p>
                <p className="mt-2 font-serif-editorial text-lg leading-relaxed text-[#F5EBDD]">
                  Small-batch extraits de parfum macerated for lasting sillage and quiet distinction.
                </p>
                <Link
                  href="/fragrance-discovery"
                  onClick={() => setMenuOpen(false)}
                  className="mt-5 inline-block border border-[#C5A46D] px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-[#C5A46D] transition-colors hover:bg-[#C5A46D] hover:text-[#21102F]"
                >
                  Find Your Signature Scent
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
