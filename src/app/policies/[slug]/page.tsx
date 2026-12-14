import React from "react";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { getPublicStoreSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

const POLICIES: Record<string, { title: string; sections: Array<{ heading: string; body: string }> }> = {
  privacy: {
    title: "Privacy Policy",
    sections: [
      {
        heading: "1. Client Data Stewardship",
        body: "ONE MAN SHOW PERFUMES collects only the personal contact, shipping, and transaction verification details required to fulfill your fragrance orders, verify payments through Razorpay, and dispatch shipments through Delhivery.",
      },
      {
        heading: "2. Payment & Credential Security",
        body: "We never store raw card numbers, UPI PINs, or net banking credentials on our servers. All payments are processed directly via Razorpay and verified server-side using cryptographic signatures.",
      },
      {
        heading: "3. Receipt Preferences",
        body: "Your selected receipt channel (WhatsApp, Email PDF, or Direct Download) is used solely to deliver your official purchase receipt.",
      },
    ],
  },
  terms: {
    title: "Terms and Conditions",
    sections: [
      {
        heading: "1. Orders & Volume Availability",
        body: "All bottle volumes (30 ml, 50 ml, 100 ml, and bespoke sizes) are priced independently and subject to live inventory availability. Orders are confirmed only upon verified server-side payment authorization.",
      },
      {
        heading: "2. Intellectual Property",
        body: "The ONE MAN SHOW PERFUMES name, monogram, bottle architecture, and written formulations remain the exclusive property of the Maison.",
      },
    ],
  },
  shipping: {
    title: "Shipping Policy",
    sections: [
      {
        heading: "1. Official Courier Partner — Delhivery",
        body: "All fragrances are packaged in reinforced protective inserts and dispatched via Delhivery with AWB tracking. PIN code serviceability can be checked prior to purchase on every product page.",
      },
      {
        heading: "2. Dispatch Timeline",
        body: "Verified orders are processed and packed within 24–48 business hours. Tracking numbers are visible immediately on your My Orders tracking page once manifested.",
      },
    ],
  },
  returns: {
    title: "Return and Refund Policy",
    sections: [
      {
        heading: "1. Sealed Flacon Standard",
        body: "For hygiene and formulation integrity, opened or unsealed perfume bottles cannot be returned. Unopened flacons in original sealed packaging may be requested for return within 7 days of delivery.",
      },
      {
        heading: "2. Transit Breakage",
        body: "In the rare event of transit damage, please contact our concierge within 24 hours of delivery with your Order ID and photographic documentation for immediate replacement.",
      },
    ],
  },
};

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();

  const store = await getPublicStoreSettings();

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-8 lg:py-20">
        <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
          ONE MAN SHOW PERFUMES — Maison Policy
        </p>
        <h1 className="mt-2 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
          {policy.title}
        </h1>

        <div className="mt-10 space-y-8 border-t border-[#C5A46D]/40 pt-8">
          {policy.sections.map((s) => (
            <section key={s.heading} className="border border-[#C5A46D]/40 bg-[#FFFDF8] p-6">
              <h2 className="font-serif-editorial text-2xl text-[#35134F]">{s.heading}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#211C24]/90">{s.body}</p>
            </section>
          ))}
        </div>
      </main>
      <Footer initialStore={store} />
    </div>
  );
}
