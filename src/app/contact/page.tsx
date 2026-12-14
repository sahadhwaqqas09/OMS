import React from "react";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getPublicStoreSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const store = await getPublicStoreSettings();

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Navbar />
      <main>
        <section className="border-b border-[#C5A46D]/40 bg-[#F5EBDD] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <p className="text-[11px] uppercase tracking-[0.32em] text-[#35134F]">
              Boutique &amp; Client Concierge
            </p>
            <h1 className="mt-3 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
              Contact {store.store_name}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-[#5C5363]">
              {store.support_info ||
                "Reach our fragrance concierge for private consultations, order support, and bespoke gifting."}
            </p>
          </div>
        </section>

        <section className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-16 sm:px-8 lg:grid-cols-12">
          <div className="border border-[#C5A46D] bg-[#FFFDF8] p-8 lg:col-span-6">
            <p className="text-[11px] uppercase tracking-[0.26em] text-[#C5A46D]">
              Official Store Address
            </p>
            <h2 className="mt-3 font-serif-editorial text-3xl text-[#21102F]">
              {store.store_name}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#211C24]">
              {store.business_address}
              <br />
              {store.city}, {store.state} — {store.pin_code}
            </p>
            <p className="mt-4 text-xs text-[#5C5363]">
              Business Hours: {store.business_hours}
            </p>
            {store.google_maps_link && (
              <a
                href={store.google_maps_link}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-block border border-[#35134F] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#35134F] hover:bg-[#35134F] hover:text-[#FFFDF8]"
              >
                Open in Google Maps
              </a>
            )}
          </div>

          <div className="border border-[#C5A46D] bg-[#F5EBDD]/55 p-8 lg:col-span-6">
            <p className="text-[11px] uppercase tracking-[0.26em] text-[#35134F]">
              Direct Channels
            </p>
            <dl className="mt-6 space-y-5 text-sm">
              <div className="border-b border-[#C5A46D]/40 pb-4">
                <dt className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                  Telephone Concierge
                </dt>
                <dd className="mt-1 font-serif-editorial text-2xl text-[#21102F]">
                  <a href={`tel:${store.contact_mobile.replace(/\s+/g, "")}`}>
                    {store.contact_mobile}
                  </a>
                </dd>
              </div>
              <div className="border-b border-[#C5A46D]/40 pb-4">
                <dt className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                  WhatsApp Concierge
                </dt>
                <dd className="mt-1 font-serif-editorial text-2xl text-[#21102F]">
                  {store.whatsapp_number}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.22em] text-[#5C5363]">
                  Electronic Mail
                </dt>
                <dd className="mt-1 font-serif-editorial text-2xl text-[#21102F] break-all">
                  <a href={`mailto:${store.contact_email}`}>{store.contact_email}</a>
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </main>
      <Footer initialStore={store} />
    </div>
  );
}
