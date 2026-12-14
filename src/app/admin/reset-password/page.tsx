"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";

function ResetFormInner() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setStatus({ type: "err", text: "Passwords do not match." });
      return;
    }
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setStatus({ type: "err", text: data.error || "Could not reset password." });
      } else {
        setStatus({ type: "ok", text: data.message || "Password updated." });
      }
    } catch {
      setStatus({ type: "err", text: "Network error." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border border-[#C5A46D] bg-[#FFFDF8] p-8 text-[#211C24]">
      <h1 className="font-serif-editorial text-3xl text-[#21102F]">Set New Password</h1>
      {!token ? (
        <p className="mt-4 text-xs text-[#8A2C2C]">Missing reset token in URL.</p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
              Confirm Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full border border-[#35134F] bg-[#35134F] py-3 text-xs uppercase tracking-[0.2em] text-[#FFFDF8]"
          >
            {submitting ? "Saving..." : "Update Password"}
          </button>
        </form>
      )}
      {status && (
        <p
          className={`mt-4 border p-3 text-xs ${
            status.type === "ok"
              ? "border-[#35134F] bg-[#F5EBDD] text-[#21102F]"
              : "border-[#8A2C2C] text-[#8A2C2C]"
          }`}
        >
          {status.text}
        </p>
      )}
      <div className="mt-5">
        <Link href="/admin/login" className="text-xs text-[#35134F] underline">
          Proceed to Admin Sign In
        </Link>
      </div>
    </div>
  );
}

export default function AdminResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#21102F] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <BrandLogo tone="light" href="/" />
        </div>
        <Suspense fallback={<div className="bg-[#FFFDF8] p-8 text-xs">Loading...</div>}>
          <ResetFormInner />
        </Suspense>
      </div>
    </div>
  );
}
