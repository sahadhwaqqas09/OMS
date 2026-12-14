import React from "react";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { HeroBottle3D } from "@/components/HeroBottle3D";
import { Navbar } from "@/components/Navbar";
import { NewsletterSection } from "@/components/NewsletterSection";
import { ProductCard } from "@/components/ProductCard";
import { SignatureScentFinder } from "@/components/SignatureScentFinder";
import { getPublicStoreSettings, listProducts } from "@/lib/db";
import { FRAGRANCE_FAMILIES } from "@/lib/types";

export const dynamic = "force-dynamic";

const FAMILY_DESCRIPTIONS: Record<string, string> = {
  Woody: "Aged agarwood, Atlas cedar, and dry Haitian vetiver.",
  Fresh: "Crushed green cardamom, white tea, and silver sage.",
  Aquatic: "Cold mineral sea salt, cypress leaf, and white driftwood.",
  Oriental: "Florentine orris butter, saffron, and Somalian incense.",
  Floral: "Spiced Damask rose, violet leaf, and night jasmine.",
  Citrus: "First-press Calabrian bergamot and Tunisian neroli.",
  Amber: "Molten golden labdanum, Siam benzoin, and sandalwood.",
  Gourmand: "Roasted cacao nibs, smoked vanilla, and Venezuelan tonka.",
};

const REVIEWS = [
  {
    quote:
      "Sovereign Oud Reserve holds its structure from morning meetings through late evening without ever turning loud. The 50 ml crystal flacon is architectural.",
    author: "Raghavendra M.",
    city: "Mumbai",
    fragrance: "Sovereign Oud Reserve — 50 ml",
  },
  {
    quote:
      "Velvet Amber Elixir feels like warm resin over wool. Having 30 ml and 100 ml options let me experience it first before investing in the full reserve.",
    author: "Ananya S.",
    city: "New Delhi",
    fragrance: "Velvet Amber Elixir — 100 ml",
  },
  {
    quote:
      "Azure Obsidian Mist is the rare aquatic that smells mineral and dry rather than sweet. Quiet confidence in a bottle.",
    author: "Vikramaditya K.",
    city: "Bengaluru",
    fragrance: "Azure Obsidian Mist — 50 ml",
  },
];

export default async function HomePage() {
  const [products, store] = await Promise.all([
    listProducts({ includeUnpublished: false }),
    getPublicStoreSettings(),
  ]);

  const featuredProducts = products.filter((p) => p.is_featured).slice(0, 4);
  const signatureSelection = products.slice(0, 3);
  const bestSellers = products.filter((p) => p.is_best_seller).slice(0, 4);
  const newArrivals = products.filter((p) => p.is_new_arrival).slice(0, 4);

  return (
    <div className="min-h-screen bg-[#FFFDF8] text-[#211C24]">
      <Navbar />

      <main>
        {/* HERO SECTION */}
        <section className="border-b border-[#C5A46D]/40 bg-[#F5EBDD]">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-20">
            {/* Left Side: Brand, Headline, Supporting Copy, CTAs */}
            <div className="lg:col-span-6">
              <div className="inline-block border border-[#C5A46D] bg-[#FFFDF8] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.32em] text-[#35134F]">
                ONE MAN SHOW PERFUMES
              </div>

              <h1 className="mt-6 font-serif-editorial text-5xl font-medium leading-[1.03] tracking-tight text-[#21102F] sm:text-6xl lg:text-7xl">
                {store.hero_headline || "SCENT IS YOUR SIGNATURE."}
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#211C24]/85 sm:text-lg">
                {store.hero_subheadline ||
                  "Discover fragrances that leave an impression long after you've left the room."}
              </p>

              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#5C5363]">
                Composed in disciplined small batches with noble woods, aged resins, and cold-pressed
                botanicals. Available across tailored 30 ml, 50 ml, and 100 ml crystal flacons.
              </p>

              <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href="/shop"
                  className="border border-[#35134F] bg-[#35134F] px-8 py-4 text-center text-xs font-medium uppercase tracking-[0.22em] text-[#FFFDF8] transition-colors hover:bg-[#21102F]"
                >
                  Shop Collection
                </Link>
                <Link
                  href="/fragrance-discovery"
                  className="border border-[#35134F] bg-transparent px-8 py-4 text-center text-xs font-medium uppercase tracking-[0.22em] text-[#21102F] transition-colors hover:bg-[#35134F] hover:text-[#FFFDF8]"
                >
                  Discover Our Fragrances
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 border-t border-[#C5A46D]/50 pt-6 text-xs">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                    Concentration
                  </p>
                  <p className="mt-1 font-serif-editorial text-lg text-[#21102F]">
                    Extrait &amp; EDP
                  </p>
                </div>
                <div className="border-l border-[#C5A46D]/40 pl-4">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                    Volumes
                  </p>
                  <p className="mt-1 font-serif-editorial text-lg text-[#21102F]">
                    30 / 50 / 100 ml
                  </p>
                </div>
                <div className="border-l border-[#C5A46D]/40 pl-4">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                    Dispatch
                  </p>
                  <p className="mt-1 font-serif-editorial text-lg text-[#21102F]">
                    Delhivery Insured
                  </p>
                </div>
              </div>
            </div>

            {/* Right Side: Interactive 3D Perfume Bottle */}
            <div className="lg:col-span-6">
              <HeroBottle3D />
            </div>
          </div>
        </section>

        {/* 1. FEATURED COLLECTION */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#C5A46D]/40 pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
                01 / Curated House Edit
              </p>
              <h2 className="mt-2 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
                Featured Collection
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs uppercase tracking-[0.22em] text-[#35134F] underline decoration-[#C5A46D] underline-offset-4 hover:text-[#21102F]"
            >
              View Entire Catalogue
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* 2. THE SIGNATURE SELECTION (Asymmetrical Editorial Layout) */}
        <section className="border-y border-[#C5A46D]/40 bg-[#F5EBDD]/60 py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
              <div className="flex flex-col justify-between lg:col-span-5">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.3em] text-[#35134F]">
                    02 / Architectural Studies
                  </p>
                  <h2 className="mt-3 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
                    The Signature Selection
                  </h2>
                  <p className="mt-5 text-sm leading-relaxed text-[#5C5363]">
                    Three defining pillars of ONE MAN SHOW PERFUMES. Each composition is available
                    in multiple bottle volumes with transparent individual pricing.
                  </p>
                </div>

                <div className="mt-8 border border-[#C5A46D] bg-[#FFFDF8] p-6">
                  <p className="text-[10px] uppercase tracking-[0.26em] text-[#C5A46D]">
                    House Note
                  </p>
                  <p className="mt-2 font-serif-editorial text-xl leading-snug text-[#21102F]">
                    &ldquo;A fragrance should never arrive before you do, nor depart before you
                    leave.&rdquo;
                  </p>
                  <Link
                    href="/collections"
                    className="mt-5 inline-block border border-[#35134F] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
                  >
                    Explore Collections
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-3 lg:col-span-7">
                {signatureSelection.map((p, index) => (
                  <Link
                    key={p.id}
                    href={`/products/${p.slug}`}
                    className={`group flex flex-col border border-[#C5A46D]/50 bg-[#FFFDF8] ${
                      index === 1 ? "lg:translate-y-6" : ""
                    }`}
                  >
                    <div className="aspect-[3/4] w-full overflow-hidden border-b border-[#C5A46D]/30 bg-[#F5EBDD]">
                      <img
                        src={p.images[0]?.image_url ?? "/images/royal-oud-signature.jpg"}
                        alt={p.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4">
                      <span className="text-[10px] uppercase tracking-[0.22em] text-[#C5A46D]">
                        0{index + 1} — {p.fragrance_family}
                      </span>
                      <h3 className="mt-1 font-serif-editorial text-2xl text-[#21102F]">
                        {p.name}
                      </h3>
                      <p className="mt-2 text-xs text-[#5C5363]">
                        {p.volumes.map((v) => v.volume_label).join(" · ")}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. BESTSELLING FRAGRANCES */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#C5A46D]/40 pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
                03 / Most Requested
              </p>
              <h2 className="mt-2 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
                Bestselling Fragrances
              </h2>
            </div>
            <Link
              href="/shop?bestSeller=true"
              className="text-xs uppercase tracking-[0.22em] text-[#35134F] underline decoration-[#C5A46D] underline-offset-4"
            >
              Shop All Best Sellers
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* 4. NEWLY ARRIVED */}
        <section className="border-t border-[#C5A46D]/40 bg-[#FFFDF8] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="flex flex-col justify-between gap-4 border-b border-[#C5A46D]/40 pb-6 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
                  04 / Recent Macerations
                </p>
                <h2 className="mt-2 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
                  Newly Arrived
                </h2>
              </div>
              <Link
                href="/shop?newArrival=true"
                className="text-xs uppercase tracking-[0.22em] text-[#35134F] underline decoration-[#C5A46D] underline-offset-4"
              >
                Explore New Arrivals
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>

        {/* 5. DISCOVER YOUR FRAGRANCE (Interactive Finder) */}
        <SignatureScentFinder products={products} />

        {/* 6. EXPLORE BY FRAGRANCE FAMILY */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
          <div className="border-b border-[#C5A46D]/40 pb-6">
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
              06 / Olfactory Architecture
            </p>
            <h2 className="mt-2 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
              Explore by Fragrance Family
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 border-t border-l border-[#C5A46D]/45 sm:grid-cols-2 lg:grid-cols-4">
            {FRAGRANCE_FAMILIES.map((family, idx) => (
              <Link
                key={family}
                href={`/shop?family=${encodeURIComponent(family)}`}
                className="group flex flex-col justify-between border-r border-b border-[#C5A46D]/45 bg-[#FFFDF8] p-7 transition-colors hover:bg-[#35134F] hover:text-[#FFFDF8]"
              >
                <div>
                  <span className="text-[10px] uppercase tracking-[0.24em] text-[#C5A46D]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 font-serif-editorial text-3xl text-[#21102F] group-hover:text-[#FFFDF8]">
                    {family}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5C5363] group-hover:text-[#F5EBDD]/80">
                    {FAMILY_DESCRIPTIONS[family]}
                  </p>
                </div>
                <span className="mt-8 text-[11px] uppercase tracking-[0.22em] text-[#35134F] group-hover:text-[#C5A46D]">
                  Explore {family}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 7. THE ART OF FRAGRANCE */}
        <section className="border-y border-[#C5A46D]/40 bg-[#F5EBDD] py-20">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="border border-[#C5A46D] bg-[#21102F] p-2">
                <img
                  src="/images/atelier-craft.jpg"
                  alt="ONE MAN SHOW PERFUMES Atelier Craftsmanship"
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-5">
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#35134F]">
                07 / The Atelier
              </p>
              <h2 className="mt-3 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
                The Art of Fragrance
              </h2>
              <p className="mt-5 text-sm leading-relaxed text-[#211C24]/85">
                Every flacon from ONE MAN SHOW PERFUMES begins with slow maceration. We allow raw
                botanical absolutes, aged woods, and resinous tinctures to rest undisturbed until
                sharp edges harmonize into a unified dry-down.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#5C5363]">
                Our deep royal purple glass shields delicate aromatic oils from light degradation,
                preserving the integrity of every top, heart, and base note from the first spray to
                the final drop.
              </p>
              <Link
                href="/about"
                className="mt-7 inline-block border border-[#35134F] bg-[#35134F] px-7 py-3.5 text-xs uppercase tracking-[0.22em] text-[#FFFDF8] hover:bg-[#21102F]"
              >
                Read the Maison Story
              </Link>
            </div>
          </div>
        </section>

        {/* 8. WHY CHOOSE ONE MAN SHOW */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
          <div className="border-b border-[#C5A46D]/40 pb-6">
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
              08 / House Standards
            </p>
            <h2 className="mt-2 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
              Why Choose ONE MAN SHOW PERFUMES
            </h2>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: "01",
                title: "Disciplined Formulation",
                body: "Focused collections built around recognizable raw materials rather than fleeting seasonal trends.",
              },
              {
                num: "02",
                title: "Multi-Volume Precision",
                body: "Choose 30 ml travel editions, 50 ml signatures, or 100 ml collector reserves with transparent pricing.",
              },
              {
                num: "03",
                title: "UV-Shielded Flacons",
                body: "Heavy royal-purple glass vessels topped with solid brushed champagne-gold hardware.",
              },
              {
                num: "04",
                title: "Verified Dispatch",
                body: "Encrypted Razorpay checkout and tracked Delhivery courier fulfillment across India.",
              },
            ].map((item) => (
              <div
                key={item.num}
                className="border border-[#C5A46D]/45 bg-[#FFFDF8] p-7"
              >
                <span className="text-xs font-semibold tracking-[0.24em] text-[#C5A46D]">
                  {item.num}
                </span>
                <h3 className="mt-4 font-serif-editorial text-2xl text-[#21102F]">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#5C5363]">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 9. CUSTOMER REVIEWS */}
        <section className="border-t border-[#C5A46D]/40 bg-[#35134F] py-20 text-[#F5EBDD]">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <div className="border-b border-[#C5A46D]/35 pb-6">
              <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
                09 / Patron Impressions
              </p>
              <h2 className="mt-2 font-serif-editorial text-4xl font-medium text-[#FFFDF8] sm:text-5xl">
                Customer Reviews
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {REVIEWS.map((r) => (
                <blockquote
                  key={r.author}
                  className="flex flex-col justify-between border border-[#C5A46D]/40 bg-[#21102F] p-8"
                >
                  <p className="font-serif-editorial text-xl leading-relaxed text-[#FFFDF8]">
                    &ldquo;{r.quote}&rdquo;
                  </p>
                  <footer className="mt-8 border-t border-[#C5A46D]/25 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A46D]">
                      {r.author} — {r.city}
                    </p>
                    <p className="mt-1 text-[11px] text-[#F5EBDD]/70">{r.fragrance}</p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>

        {/* 10. NEWSLETTER SUBSCRIPTION */}
        <NewsletterSection />
      </main>

      {/* 11. LUXURY FOOTER */}
      <Footer initialStore={store} />
    </div>
  );
}
