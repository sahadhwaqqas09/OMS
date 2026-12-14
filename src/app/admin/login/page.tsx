"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [mode, setMode] = useState<"login" | "setup" | "forgot">("login");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  // First-time setup fields
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");

  // Forgot password field
  const [resetEmail, setResetEmail] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/auth/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { authenticated?: boolean; needsSetup?: boolean }) => {
        if (d.authenticated) {
          router.replace("/admin");
          return;
        }
        if (d.needsSetup) {
          setNeedsSetup(true);
          setMode("setup");
        }
      })
      .finally(() => setChecking(false));
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Sign in failed." });
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setMessage({ type: "err", text: "Network error during sign in." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          username,
          email,
          password: setupPassword,
          setup_token: setupToken || undefined,
        }),
      });
      const data = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Setup failed." });
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setMessage({ type: "err", text: "Network error during setup." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Reset request failed." });
      } else {
        setMessage({ type: "ok", text: data.message || "Reset link dispatched." });
      }
    } catch {
      setMessage({ type: "err", text: "Network error." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#21102F] px-4 py-12 text-[#F5EBDD]">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <BrandLogo tone="light" href="/" />
        </div>

        <div className="border border-[#C5A46D] bg-[#FFFDF8] p-8 text-[#211C24]">
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#C5A46D]">
            Restricted Maison Console
          </p>
          <h1 className="mt-2 font-serif-editorial text-3xl text-[#21102F]">
            {mode === "setup"
              ? "Initialize Owner Account"
              : mode === "forgot"
                ? "Administrator Password Reset"
                : "Administrator Sign In"}
          </h1>

          {checking ? (
            <p className="mt-6 text-xs text-[#5C5363]">Verifying administrator status...</p>
          ) : (
            <>
              {mode === "setup" && (
                <form onSubmit={handleSetup} className="mt-6 space-y-4">
                  <p className="border border-[#C5A46D] bg-[#F5EBDD] p-3 text-xs text-[#21102F]">
                    No administrator account exists yet. Create your private owner credentials below.
                  </p>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
                      Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="owner"
                      className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
                      Owner Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
                      Password (min 8 characters) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
                      Setup Token (if configured in .env)
                    </label>
                    <input
                      type="password"
                      value={setupToken}
                      onChange={(e) => setSetupToken(e.target.value)}
                      className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full border border-[#35134F] bg-[#35134F] py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#FFFDF8] hover:bg-[#21102F] disabled:opacity-50"
                  >
                    {submitting ? "Creating Account..." : "Create Owner Account"}
                  </button>
                </form>
              )}

              {mode === "login" && (
                <form onSubmit={handleLogin} className="mt-6 space-y-4">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
                      Email or Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
                      Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full border border-[#35134F] bg-[#35134F] py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#FFFDF8] hover:bg-[#21102F] disabled:opacity-50"
                  >
                    {submitting ? "Authenticating..." : "Sign In"}
                  </button>
                  <div className="flex justify-between pt-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("forgot");
                        setMessage(null);
                      }}
                      className="text-[#35134F] underline"
                    >
                      Forgot password?
                    </button>
                    {needsSetup && (
                      <button
                        type="button"
                        onClick={() => setMode("setup")}
                        className="text-[#35134F] underline"
                      >
                        First-time setup
                      </button>
                    )}
                  </div>
                </form>
              )}

              {mode === "forgot" && (
                <form onSubmit={handleForgot} className="mt-6 space-y-4">
                  <p className="text-xs text-[#5C5363]">
                    Enter your registered administrator email. Requires an active Email provider in{" "}
                    <code>.env</code>.
                  </p>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.2em] text-[#5C5363]">
                      Administrator Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="mt-1 w-full border border-[#C5A46D] px-3 py-2.5 text-sm focus:border-[#35134F] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full border border-[#35134F] bg-[#35134F] py-3.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#FFFDF8] hover:bg-[#21102F] disabled:opacity-50"
                  >
                    {submitting ? "Sending..." : "Send Reset Link"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setMessage(null);
                    }}
                    className="block pt-2 text-xs text-[#35134F] underline"
                  >
                    Back to Sign In
                  </button>
                </form>
              )}

              {message && (
                <p
                  className={`mt-4 border p-3 text-xs ${
                    message.type === "ok"
                      ? "border-[#35134F] bg-[#F5EBDD] text-[#21102F]"
                      : "border-[#8A2C2C] bg-[#FFFDF8] text-[#8A2C2C]"
                  }`}
                >
                  {message.text}
                </p>
              )}
            </>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs uppercase tracking-[0.2em] text-[#C5A46D] hover:underline">
            Return to Storefront
          </Link>
        </div>
      </div>

      <p className="mt-10 text-center text-[10px] tracking-[0.18em] text-[#F5EBDD]/40">
        ONE MAN SHOW PERFUMES · Created by YAZQAS
      </p>
    </div>
  );
}
