import React from "react";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getPublicStoreSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const store = await getPublicStoreSettings();

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Navbar />
      <main>
        <section className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <p className="text-[11px] uppercase tracking-[0.32em] text-[#35134F]">
              The Maison
            </p>
            <h1 className="mt-3 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-6xl">
              About ONE MAN SHOW PERFUMES
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#211C24]/85">
              An independent fragrance house shaped by architectural clarity, disciplined raw
              materials, and quiet permanence.
            </p>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 py-16 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="border border-[#C5A46D] bg-[#21102F] p-2">
              <img
                src="/images/atelier-craft.jpg"
                alt="ONE MAN SHOW PERFUMES Atelier"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
          <div className="space-y-5 text-sm leading-relaxed text-[#211C24]/90 lg:col-span-6">
            <h2 className="font-serif-editorial text-3xl text-[#21102F]">
              Restraint Over Excess
            </h2>
            <p>
              ONE MAN SHOW PERFUMES was established with a singular conviction: a personal scent
              should feel deliberate rather than ornamental. Every composition is built around a
              clear structural core—aged Assam oud, Florentine orris butter, golden labdanum, or
              cold-pressed Calabrian bergamot—without synthetic clutter.
            </p>
            <p>
              Each flacon is housed in deep royal-purple glass crowned with solid brushed
              champagne-gold hardware. Offering 30 ml, 50 ml, and 100 ml editions allows patrons to
              live with a composition across seasons before committing to a full reserve bottle.
            </p>
            <div className="pt-4">
              <Link
                href="/shop"
                className="inline-block border border-[#35134F] bg-[#35134F] px-8 py-4 text-xs uppercase tracking-[0.22em] text-[#FFFDF8] hover:bg-[#21102F]"
              >
                Explore the Collection
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer initialStore={store} />
    </div>
  );
}
