"use client";

import React, { useEffect, useState } from "react";
import { useCart } from "./CartProvider";

interface PublicCoupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
}

export function CouponPanel() {
  const { cart, applyDiscount } = useCart();
  const [activeCoupons, setActiveCoupons] = useState<PublicCoupon[]>([]);
  const [discountInput, setDiscountInput] = useState("");
  const [discountMsg, setDiscountMsg] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/discounts/active", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { discounts?: PublicCoupon[] } | null) => {
        if (d?.discounts) setActiveCoupons(d.discounts);
      })
      .catch(() => {});
  }, []);

  if (!cart) return null;

  const submitDiscountCode = async (rawCode: string | null) => {
    setDiscountMsg(null);
    setBusy(true);
    try {
      const updated = await applyDiscount(rawCode);
      if (updated.discount_notice) {
        setDiscountMsg({
          type: "err",
          msg: `Add ₹${updated.discount_notice.remaining_inr.toLocaleString("en-IN")} more to use coupon ${updated.discount_notice.code} (minimum shopping ₹${updated.discount_notice.min_order_amount.toLocaleString("en-IN")}).`,
        });
      } else if (updated.discount_code) {
        setDiscountMsg({
          type: "ok",
          msg: `Coupon ${updated.discount_code} applied (₹${updated.discount_amount_inr.toLocaleString("en-IN")} saved).`,
        });
      } else {
        setDiscountMsg({ type: "ok", msg: "Coupon removed." });
      }
    } catch (err) {
      setDiscountMsg({
        type: "err",
        msg: err instanceof Error ? err.message : "Invalid coupon code.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 border-t border-[#C5A46D]/40 pt-5">
      <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
        Coupon / Discount Code
      </label>
      <div className="mt-2 flex gap-2">
        <input
          type="text"
          value={discountInput}
          onChange={(e) => setDiscountInput(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void submitDiscountCode(discountInput.trim() || null);
            }
          }}
          placeholder={cart.discount_code || "Enter coupon code"}
          className="flex-1 border border-[#C5A46D] bg-[#FFFDF8] px-3 py-2 text-xs uppercase tracking-wider text-[#21102F] focus:border-[#35134F] focus:outline-none"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => void submitDiscountCode(discountInput.trim() || null)}
          className="border border-[#35134F] bg-[#35134F] px-4 py-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[#FFFDF8] disabled:opacity-50"
        >
          {busy ? "..." : "Apply"}
        </button>
      </div>

      {cart.discount_code && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void submitDiscountCode(null)}
          className="mt-2 text-[11px] text-[#8A2C2C] underline"
        >
          Remove {cart.discount_code}
        </button>
      )}

      {cart.discount_notice && (
        <div className="mt-3 border border-[#35134F] bg-[#FFFDF8] p-3 text-xs text-[#21102F]">
          <p className="font-semibold text-[#35134F]">
            Add ₹{cart.discount_notice.remaining_inr.toLocaleString("en-IN")} more to use coupon{" "}
            {cart.discount_notice.code}
          </p>
          <p className="mt-1 text-[11px] text-[#5C5363]">
            {cart.discount_notice.discount_label} on orders of ₹
            {cart.discount_notice.min_order_amount.toLocaleString("en-IN")} or more.
          </p>
        </div>
      )}

      {discountMsg && !cart.discount_notice && (
        <p
          className={`mt-2 text-xs ${
            discountMsg.type === "ok" ? "text-[#35134F]" : "text-[#8A2C2C]"
          }`}
        >
          {discountMsg.msg}
        </p>
      )}

      {activeCoupons.length > 0 && (
        <div className="mt-4 space-y-2.5 border-t border-[#C5A46D]/35 pt-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#35134F]">
            Available Privilege Coupons
          </p>
          {activeCoupons.map((coupon) => {
            const remaining = Math.max(0, Math.ceil(coupon.min_order_amount - cart.subtotal_inr));
            const pct =
              coupon.min_order_amount > 0
                ? Math.min(100, Math.round((cart.subtotal_inr / coupon.min_order_amount) * 100))
                : 100;
            const label =
              coupon.discount_type === "percentage"
                ? `${coupon.discount_value}% off`
                : `₹${Number(coupon.discount_value).toLocaleString("en-IN")} off`;
            const isApplied = cart.discount_code === coupon.code && cart.discount_amount_inr > 0;

            return (
              <div
                key={coupon.id}
                className="border border-[#C5A46D]/60 bg-[#FFFDF8] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold tracking-wider text-[#35134F]">
                    {coupon.code} · {label}
                  </span>
                  {remaining === 0 ? (
                    <button
                      type="button"
                      disabled={isApplied || busy}
                      onClick={() => {
                        setDiscountInput(coupon.code);
                        void submitDiscountCode(coupon.code);
                      }}
                      className="border border-[#35134F] bg-[#35134F] px-2.5 py-1 text-[10px] uppercase tracking-wider text-[#FFFDF8] disabled:opacity-50"
                    >
                      {isApplied ? "Applied" : "Apply"}
                    </button>
                  ) : (
                    <span className="text-[10px] uppercase tracking-wider text-[#5C5363]">
                      Min ₹{Number(coupon.min_order_amount).toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
                {remaining > 0 ? (
                  <>
                    <p className="mt-1.5 text-[11px] font-medium text-[#21102F]">
                      Add ₹{remaining.toLocaleString("en-IN")} more to use this coupon
                    </p>
                    <div className="mt-2 h-1.5 w-full bg-[#F5EBDD]">
                      <div
                        className="h-full bg-[#C5A46D] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <p className="mt-1 text-[11px] text-[#35134F]">
                    {coupon.description || "Minimum shopping requirement met."}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
