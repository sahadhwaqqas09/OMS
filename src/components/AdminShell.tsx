"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

const ADMIN_NAV_ITEMS = [
  { label: "Overview", href: "/admin" },
  { label: "Products", href: "/admin/products" },
  { label: "Add Product", href: "/admin/products/new" },
  { label: "Categories", href: "/admin/categories" },
  { label: "Volume & Pricing", href: "/admin/volumes" },
  { label: "Inventory", href: "/admin/inventory" },
  { label: "Orders", href: "/admin/orders" },
  { label: "Discounts", href: "/admin/discounts" },
  { label: "Payments", href: "/admin/payments" },
  { label: "Delivery", href: "/admin/delivery" },
  { label: "Customers", href: "/admin/customers" },
  { label: "Store Information", href: "/admin/store-info" },
  { label: "Website Settings", href: "/admin/settings" },
  { label: "Administrators", href: "/admin/administrators" },
  { label: "API Configuration", href: "/admin/api-config" },
];

export function AdminShell({
  adminName,
  adminEmail,
  children,
}: {
  adminName: string;
  adminEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const renderLinks = () => (
    <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Administrator Menu">
      <ul className="space-y-1">
        {ADMIN_NAV_ITEMS.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block border px-3.5 py-2.5 text-xs uppercase tracking-[0.18em] transition-colors ${
                  active
                    ? "border-[#C5A46D] bg-[#35134F] text-[#FFFDF8]"
                    : "border-transparent text-[#F5EBDD]/80 hover:border-[#C5A46D]/40 hover:bg-[#35134F]/50 hover:text-[#FFFDF8]"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 border-t border-[#C5A46D]/25 pt-4">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full border border-[#C5A46D]/60 px-3.5 py-2.5 text-left text-xs uppercase tracking-[0.18em] text-[#C5A46D] transition-colors hover:bg-[#C5A46D] hover:text-[#21102F]"
        >
          {loggingOut ? "Signing Out..." : "Logout"}
        </button>
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#FFFDF8] text-[#211C24]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#C5A46D]/45 bg-[#21102F] text-[#F5EBDD] lg:flex">
        <div className="border-b border-[#C5A46D]/35 px-5 py-6">
          <BrandLogo tone="light" compact href="/admin" />
          <p className="mt-3 text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
            Maison Administration
          </p>
        </div>
        {renderLinks()}
        <div className="border-t border-[#C5A46D]/25 p-4 text-[11px] text-[#F5EBDD]/70">
          <p className="font-semibold text-[#FFFDF8]">{adminName}</p>
          <p className="truncate">{adminEmail}</p>
          <Link
            href="/"
            className="mt-2 inline-block text-[10px] uppercase tracking-[0.18em] text-[#C5A46D] underline"
          >
            View Storefront
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="flex w-72 flex-col border-r border-[#C5A46D] bg-[#21102F] text-[#F5EBDD]">
            <div className="flex items-center justify-between border-b border-[#C5A46D]/35 px-4 py-4">
              <BrandLogo tone="light" compact href="/admin" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close admin navigation"
                className="border border-[#C5A46D] p-1.5 text-[#F5EBDD]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderLinks()}
          </div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#C5A46D]/40 bg-[#F5EBDD] px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="border border-[#35134F] p-2 text-[#21102F] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#35134F]">
              ONE MAN SHOW PERFUMES — Executive Dashboard
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="hidden text-[#5C5363] sm:inline">{adminEmail}</span>
            <Link
              href="/"
              className="border border-[#35134F] px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
            >
              Storefront
            </Link>
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
