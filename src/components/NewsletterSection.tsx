"use client";

import React, { useState } from "react";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus({ type: "err", msg: data.error || "Subscription failed." });
      } else {
        setStatus({ type: "ok", msg: data.message || "Subscribed to the private ledger." });
        setEmail("");
      }
    } catch {
      setStatus({ type: "err", msg: "Network error. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="border-t border-[#C5A46D]/40 bg-[#F5EBDD] py-20">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-8">
        <p className="text-[11px] uppercase tracking-[0.32em] text-[#35134F]">
          The Private Ledger
        </p>
        <h2 className="mt-3 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
          Receive Numbered Edition Dispatches
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#5C5363]">
          Private invitations to small-batch releases, seasonal macerations, and atelier openings from
          ONE MAN SHOW PERFUMES.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-8 flex max-w-lg flex-col gap-3 sm:flex-row"
        >
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="flex-1 border border-[#35134F]/40 bg-[#FFFDF8] px-4 py-3.5 text-sm text-[#211C24] placeholder:text-[#5C5363] focus:border-[#35134F] focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="border border-[#35134F] bg-[#35134F] px-8 py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#FFFDF8] transition-colors hover:bg-[#21102F] disabled:opacity-50"
          >
            {submitting ? "Registering..." : "Subscribe"}
          </button>
        </form>

        {status && (
          <p
            className={`mx-auto mt-4 max-w-lg border px-4 py-2.5 text-xs ${
              status.type === "ok"
                ? "border-[#C5A46D] bg-[#FFFDF8] text-[#21102F]"
                : "border-[#8A2C2C] bg-[#FFFDF8] text-[#8A2C2C]"
            }`}
          >
            {status.msg}
          </p>
        )}
      </div>
    </section>
  );
}
