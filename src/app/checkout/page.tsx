"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { useCart } from "@/components/CartProvider";
import { CouponPanel } from "@/components/CouponPanel";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: unknown) => void) => void;
    };
  }
}

export default function CheckoutPage() {
  const { cart, loading, refreshCart } = useCart();
  const router = useRouter();

  const [razorpayConfigured, setRazorpayConfigured] = useState<boolean | null>(null);
  const [razorpayMode, setRazorpayMode] = useState<"test" | "live" | "unconfigured">("unconfigured");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">("cod");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    customer_name: "",
    customer_mobile: "",
    customer_email: "",
    shipping_house: "",
    shipping_street: "",
    shipping_area: "",
    shipping_city: "",
    shipping_state: "",
    shipping_pin_code: "",
    shipping_landmark: "",
    delivery_instructions: "",
  });

  useEffect(() => {
    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          d: {
            integrations?: {
              razorpay?: { configured: boolean; mode: "test" | "live" | "unconfigured" };
            };
          } | null
        ) => {
          if (d?.integrations?.razorpay) {
            setRazorpayConfigured(d.integrations.razorpay.configured);
            setRazorpayMode(d.integrations.razorpay.mode);
            if (d.integrations.razorpay.configured) {
              setPaymentMethod("razorpay");
            }
          }
        }
      )
      .catch(() => {});
  }, []);

  const updateField = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (paymentMethod === "razorpay" && !razorpayConfigured) {
      setErrorMsg(
        "Razorpay API keys are not configured yet. Please select Cash on Delivery (COD) or configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_method: paymentMethod,
          ...form,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        paymentMethod?: "cod" | "razorpay";
        orderNumber?: string;
        accessToken?: string;
        razorpayOrderId?: string;
        amountPaise?: number;
        currency?: string;
        razorpayKeyId?: string;
      };

      if (!res.ok || !data.orderNumber) {
        setErrorMsg(data.error || "Unable to complete checkout.");
        setSubmitting(false);
        return;
      }

      // Cash on Delivery (COD) completion
      if (data.paymentMethod === "cod") {
        await refreshCart();
        router.push(
          `/order-confirmation/${encodeURIComponent(data.orderNumber)}?token=${encodeURIComponent(data.accessToken!)}`
        );
        return;
      }

      if (!data.razorpayOrderId || !data.razorpayKeyId) {
        setErrorMsg("Unable to initiate Razorpay checkout.");
        setSubmitting(false);
        return;
      }

      if (typeof window.Razorpay === "undefined") {
        setErrorMsg("Razorpay checkout script failed to load. Please refresh and try again.");
        setSubmitting(false);
        return;
      }

      const rpOrderId = data.razorpayOrderId;
      const orderNum = data.orderNumber;

      const rzp = new window.Razorpay({
        key: data.razorpayKeyId,
        amount: data.amountPaise,
        currency: data.currency || "INR",
        name: "ONE MAN SHOW PERFUMES",
        description: `Order ${orderNum}`,
        order_id: rpOrderId,
        prefill: {
          name: form.customer_name,
          email: form.customer_email,
          contact: form.customer_mobile,
        },
        theme: {
          color: "#35134F",
        },
        modal: {
          ondismiss: async () => {
            await fetch("/api/payments/failed", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: rpOrderId,
                status: "abandoned",
                reason: "Customer closed payment window.",
              }),
            }).catch(() => {});
            setErrorMsg("Payment was cancelled before completion. Your bag remains intact.");
            setSubmitting(false);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyData = (await verifyRes.json()) as {
              verified?: boolean;
              orderNumber?: string;
              accessToken?: string;
              error?: string;
            };
            if (!verifyRes.ok || !verifyData.verified) {
              setErrorMsg(verifyData.error || "Server-side payment verification failed.");
              setSubmitting(false);
              return;
            }
            await refreshCart();
            router.push(
              `/order-confirmation/${encodeURIComponent(verifyData.orderNumber!)}?token=${encodeURIComponent(verifyData.accessToken!)}`
            );
          } catch {
            setErrorMsg("Network error while verifying payment signature.");
            setSubmitting(false);
          }
        },
      });

      rzp.on("payment.failed", async (failData: unknown) => {
        const errObj = failData as { error?: { description?: string } };
        await fetch("/api/payments/failed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            razorpay_order_id: rpOrderId,
            status: "failed",
            reason: errObj?.error?.description || "Payment failed at gateway.",
          }),
        }).catch(() => {});
        setErrorMsg(errObj?.error?.description || "Payment failed. Please try another method.");
        setSubmitting(false);
      });

      rzp.open();
    } catch {
      setErrorMsg("Unexpected error initiating checkout.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFDF8]">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-8 lg:py-16">
        <div className="border-b border-[#C5A46D]/40 pb-6">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#C5A46D]">
            Encrypted Checkout — ONE MAN SHOW PERFUMES
          </p>
          <h1 className="mt-2 font-serif-editorial text-4xl font-medium text-[#21102F] sm:text-5xl">
            Delivery &amp; Payment
          </h1>
        </div>

        {razorpayConfigured && razorpayMode === "test" && (
          <div className="mt-8 border border-[#C5A46D] bg-[#F5EBDD]/60 px-5 py-3 text-xs text-[#35134F]">
            Razorpay Test Mode Active — UPI, Cards, and Net Banking verified server-side. Cash on
            Delivery (COD) is also available.
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-sm text-[#5C5363]">Loading order summary...</div>
        ) : !cart || cart.items.length === 0 ? (
          <div className="mt-10 border border-[#C5A46D]/50 bg-[#F5EBDD]/40 p-12 text-center">
            <h2 className="font-serif-editorial text-3xl text-[#21102F]">
              Your shopping bag is empty.
            </h2>
            <Link
              href="/shop"
              className="mt-6 inline-block border border-[#35134F] bg-[#35134F] px-8 py-4 text-xs uppercase tracking-[0.22em] text-[#FFFDF8]"
            >
              Return to Catalogue
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleCheckoutSubmit}
            className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12"
          >
            {/* Left: Delivery Details Form */}
            <div className="space-y-8 lg:col-span-7">
              <section className="border border-[#C5A46D]/45 bg-[#FFFDF8] p-6 sm:p-8">
                <h2 className="border-b border-[#C5A46D]/35 pb-3 text-xs font-semibold uppercase tracking-[0.26em] text-[#35134F]">
                  01 / Client Contact Information
                </h2>
                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      Customer Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.customer_name}
                      onChange={(e) => updateField("customer_name", e.target.value)}
                      placeholder="Full legal name"
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={form.customer_mobile}
                      onChange={(e) => updateField("customer_mobile", e.target.value)}
                      placeholder="+919820000100 or 10-digit mobile"
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={form.customer_email}
                      onChange={(e) => updateField("customer_email", e.target.value)}
                      placeholder="you@domain.com"
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              <section className="border border-[#C5A46D]/45 bg-[#FFFDF8] p-6 sm:p-8">
                <h2 className="border-b border-[#C5A46D]/35 pb-3 text-xs font-semibold uppercase tracking-[0.26em] text-[#35134F]">
                  02 / Shipping Address (Delhivery Dispatch)
                </h2>
                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      House / Building Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.shipping_house}
                      onChange={(e) => updateField("shipping_house", e.target.value)}
                      placeholder="Flat 402, Heritage Residency"
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      Street Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.shipping_street}
                      onChange={(e) => updateField("shipping_street", e.target.value)}
                      placeholder="Linking Road"
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      Area / Locality *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.shipping_area}
                      onChange={(e) => updateField("shipping_area", e.target.value)}
                      placeholder="Bandra West"
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.shipping_city}
                      onChange={(e) => updateField("shipping_city", e.target.value)}
                      placeholder="Mumbai"
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.shipping_state}
                      onChange={(e) => updateField("shipping_state", e.target.value)}
                      placeholder="Maharashtra"
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      maxLength={6}
                      pattern="[0-9]{6}"
                      value={form.shipping_pin_code}
                      onChange={(e) =>
                        updateField("shipping_pin_code", e.target.value.replace(/[^0-9]/g, ""))
                      }
                      placeholder="400050"
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      value={form.shipping_landmark}
                      onChange={(e) => updateField("shipping_landmark", e.target.value)}
                      placeholder="Near..."
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] uppercase tracking-[0.18em] text-[#5C5363]">
                      Delivery Instructions (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={form.delivery_instructions}
                      onChange={(e) => updateField("delivery_instructions", e.target.value)}
                      placeholder="Gate instructions or preferred delivery window..."
                      className="mt-1.5 w-full border border-[#C5A46D]/70 bg-[#FFFDF8] px-4 py-3 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            </div>

            {/* Right: Order Summary & Payment Method Selection */}
            <aside className="lg:col-span-5">
              <div className="border border-[#C5A46D] bg-[#F5EBDD]/55 p-6 sm:p-8">
                <h2 className="border-b border-[#C5A46D]/40 pb-3 text-xs font-semibold uppercase tracking-[0.26em] text-[#35134F]">
                  Order Summary
                </h2>

                <ul className="mt-5 divide-y divide-[#C5A46D]/30">
                  {cart.items.map((item) => (
                    <li key={item.id} className="flex justify-between py-3 text-xs">
                      <div>
                        <p className="font-serif-editorial text-lg text-[#21102F]">
                          {item.product_name}
                        </p>
                        <p className="text-[#5C5363]">
                          {item.volume_label} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-medium text-[#21102F]">
                        ₹{item.line_total_inr.toLocaleString("en-IN")}
                      </span>
                    </li>
                  ))}
                </ul>

                <CouponPanel />

                <dl className="mt-5 space-y-2.5 border-t border-[#C5A46D]/40 pt-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[#5C5363]">Subtotal</dt>
                    <dd>₹{cart.subtotal_inr.toLocaleString("en-IN")}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5C5363]">Delivery Fee</dt>
                    <dd>
                      {cart.delivery_fee_inr === 0
                        ? "Complimentary"
                        : `₹${cart.delivery_fee_inr.toLocaleString("en-IN")}`}
                    </dd>
                  </div>
                  {cart.discount_amount_inr > 0 && (
                    <div className="flex justify-between text-[#35134F]">
                      <dt>Discount ({cart.discount_code})</dt>
                      <dd>− ₹{cart.discount_amount_inr.toLocaleString("en-IN")}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-[#C5A46D] pt-4 font-semibold text-[#21102F]">
                    <dt>Final Amount</dt>
                    <dd className="font-serif-editorial text-2xl">
                      ₹{cart.total_amount_inr.toLocaleString("en-IN")}
                    </dd>
                  </div>
                </dl>

                {/* Payment Method Selector */}
                <div className="mt-6 space-y-3 border-t border-[#C5A46D]/40 pt-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#35134F]">
                    03 / Select Payment Method
                  </p>

                  <label
                    className={`flex cursor-pointer items-start gap-3 border p-4 text-xs transition-colors ${
                      paymentMethod === "cod"
                        ? "border-[#35134F] bg-[#FFFDF8]"
                        : "border-[#C5A46D]/60 bg-[#FFFDF8]/70"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                      className="mt-0.5 accent-[#35134F]"
                    />
                    <div>
                      <p className="font-semibold uppercase tracking-[0.16em] text-[#21102F]">
                        Cash on Delivery (COD)
                      </p>
                      <p className="mt-1 text-[11px] text-[#5C5363]">
                        Pay ₹{cart.total_amount_inr.toLocaleString("en-IN")} at delivery via cash or
                        UPI to the Delhivery courier partner.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex cursor-pointer items-start gap-3 border p-4 text-xs transition-colors ${
                      paymentMethod === "razorpay"
                        ? "border-[#35134F] bg-[#FFFDF8]"
                        : "border-[#C5A46D]/60 bg-[#FFFDF8]/70"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      checked={paymentMethod === "razorpay"}
                      onChange={() => setPaymentMethod("razorpay")}
                      className="mt-0.5 accent-[#35134F]"
                    />
                    <div>
                      <p className="font-semibold uppercase tracking-[0.16em] text-[#21102F]">
                        Online Payment (Razorpay)
                      </p>
                      <p className="mt-1 text-[11px] text-[#5C5363]">
                        {razorpayConfigured
                          ? "UPI, Credit Cards, Debit Cards, Net Banking, and Wallets."
                          : "Razorpay keys not configured yet — choose Cash on Delivery or configure keys."}
                      </p>
                    </div>
                  </label>
                </div>

                {errorMsg && (
                  <p className="mt-4 border border-[#8A2C2C] bg-[#FFFDF8] p-3 text-xs text-[#8A2C2C]">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || (paymentMethod === "razorpay" && !razorpayConfigured)}
                  className="mt-6 w-full border border-[#35134F] bg-[#35134F] py-4 text-xs font-semibold uppercase tracking-[0.22em] text-[#FFFDF8] transition-colors hover:bg-[#21102F] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Placing Order..."
                    : paymentMethod === "cod"
                      ? `Place COD Order — ₹${cart.total_amount_inr.toLocaleString("en-IN")}`
                      : razorpayConfigured
                        ? `Pay ₹${cart.total_amount_inr.toLocaleString("en-IN")} with Razorpay`
                        : "Online Payment Disabled (Select COD Above)"}
                </button>
              </div>
            </aside>
          </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
