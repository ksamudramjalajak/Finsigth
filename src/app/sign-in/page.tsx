"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { FinSightLogo } from "@/components/FinSightLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // MFA step
  const [mfaChallengeId, setMfaChallengeId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [demoOtpHint, setDemoOtpHint] = useState("");

  const performSignIn = async (loginEmail: string, loginPassword: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }

      if (data.mfaRequired) {
        setMfaChallengeId(data.challengeId);
        setDemoOtpHint(data.demoCode || "");
        setLoading(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performSignIn(email, password);
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallengeId) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/mfa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: mfaChallengeId, code: mfaCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid verification code.");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Failed to verify MFA code.");
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Demo sign in failed.");
        setLoading(false);
        return;
      }
      if (data.mfaRequired) {
        setEmail(data.email || "jaraso@gmail.com");
        setMfaChallengeId(data.challengeId);
        setDemoOtpHint(data.demoCode || "");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-[#0b0b0e] text-white flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 rounded-3xl overflow-hidden border border-zinc-800 bg-[#121216] shadow-2xl">
        {/* Left Auth Form matching Report Section 5.1 */}
        <div className="p-8 sm:p-12 flex flex-col justify-center">
          <div className="mb-8">
            <FinSightLogo size="lg" lightText />
          </div>

          {!mfaChallengeId ? (
            <>
              <h1 className="text-3xl font-bold tracking-tight">Sign In</h1>
              <p className="text-zinc-400 text-sm mt-1.5 mb-7">
                Please enter your details
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                    Email
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                    className="bg-[#1c1c21] border-zinc-700 text-white placeholder:text-zinc-500 h-11"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-medium text-zinc-200">
                      Password
                    </label>
                    <Link
                      href="/recover"
                      className="text-xs text-violet-400 hover:text-violet-300"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    className="bg-[#1c1c21] border-zinc-700 text-white placeholder:text-zinc-500 h-11"
                  />
                </div>

                {error && (
                  <p className="text-sm text-rose-400 bg-rose-950/40 border border-rose-900 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-11 text-sm font-semibold mt-2"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    "Sign In"
                  )}
                </Button>
              </form>

              <div className="mt-5 pt-5 border-t border-zinc-800 space-y-3">
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/10 px-4 py-2.5 text-xs font-medium text-violet-300 hover:bg-violet-500/20 transition-colors"
                >
                  <Sparkles className="h-4 w-4" />
                  Quick Sign In as Demo User (Jaraso — jaraso@gmail.com)
                </button>

                <p className="text-center text-sm text-zinc-400">
                  Don&apos;t have an account?{" "}
                  <Link
                    href="/sign-up"
                    className="text-violet-400 hover:text-violet-300 font-medium"
                  >
                    Sign up
                  </Link>
                </p>
              </div>
            </>
          ) : (
            <form onSubmit={handleVerifyMfa} className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-violet-500/15 border border-violet-500/30 px-3 py-1 text-xs text-violet-300">
                <ShieldCheck className="h-4 w-4" />
                Multi-Factor Authentication
              </div>
              <h1 className="text-2xl font-bold">Verify Your Identity</h1>
              <p className="text-sm text-zinc-400">
                Enter the 6-digit security verification code for <span className="text-white">{email}</span>.
              </p>

              {demoOtpHint && (
                <div className="rounded-xl bg-emerald-950/50 border border-emerald-800 px-3.5 py-2.5 text-xs text-emerald-300">
                  Local Demo OTP Code: <span className="font-mono font-bold text-sm">{demoOtpHint}</span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                  6-Digit Code
                </label>
                <Input
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456"
                  maxLength={6}
                  required
                  className="bg-[#1c1c21] border-zinc-700 text-white font-mono tracking-[0.4em] text-center text-lg h-12"
                />
              </div>

              {error && (
                <p className="text-sm text-rose-400 bg-rose-950/40 border border-rose-900 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <Button type="submit" size="lg" className="w-full h-11" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify & Continue"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setMfaChallengeId(null);
                  setMfaCode("");
                  setError("");
                }}
                className="w-full text-xs text-zinc-400 hover:text-white"
              >
                Back to Sign In
              </button>
            </form>
          )}
        </div>

        {/* Right Showcase Panel (inspired by auth-asset in Section 5.2.1) */}
        <div className="hidden lg:flex flex-col justify-between p-10 bg-gradient-to-br from-violet-950/80 via-[#18122b] to-[#121216] border-l border-zinc-800">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-violet-200">
              <Lock className="h-3.5 w-3.5" />
              AES-256 Encrypted Banking Hub
            </span>
            <h2 className="text-2xl font-bold leading-snug">
              All your accounts, spending insights, and goals in one intuitive dashboard.
            </h2>
            <p className="text-sm text-zinc-300/80">
              Connect institutions via Plaid-style linking, track categorized transactions, manage monthly budgets, and transfer funds seamlessly.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/40 p-5 space-y-4 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-400">Combined Balance</p>
                <p className="text-2xl font-bold">₹4,560.50</p>
              </div>
              <span className="rounded-full bg-emerald-500/20 text-emerald-300 text-xs px-2.5 py-1 font-medium">
                Live Sync Active
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center rounded-lg bg-white/5 px-3 py-2">
                <span>Plaid Checking •••• 1234</span>
                <span className="font-semibold">₹1,110.00</span>
              </div>
              <div className="flex justify-between items-center rounded-lg bg-white/5 px-3 py-2">
                <span>Advantage Savings •••• 4821</span>
                <span className="font-semibold">₹3,450.50</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
