"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { FinSightLogo } from "@/components/FinSightLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RecoverAccountPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [step, setStep] = useState<"request" | "reset" | "done">("request");
  const [demoCode, setDemoCode] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const requestCode = async (targetEmail: string, isResend = false) => {
    const trimmedEmail = targetEmail.trim();
    if (!trimmedEmail) return;

    if (isResend) {
      setResending(true);
    } else {
      setLoading(true);
    }
    setError("");
    setNotFound(false);
    setStatusMessage("");

    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email: trimmedEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to start recovery.");
        setNotFound(Boolean(data.notFound));
        return;
      }
      setEmail(trimmedEmail);
      setDemoCode(data.demoCode || "");
      setEmailSent(Boolean(data.emailSent));
      setCode("");
      setStep("reset");
      if (isResend) {
        setStatusMessage(
          data.emailSent
            ? `A new 6-digit recovery code was sent to ${trimmedEmail}.`
            : "A new 6-digit recovery code has been generated."
        );
      }
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
      setResending(false);
    }
  };

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    await requestCode(email, false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setStatusMessage("");

    const trimmedCode = code.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      setError("Please enter the 6-digit numeric verification code.");
      return;
    }
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset",
          email: email.trim(),
          code: trimmedCode,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reset password.");
        return;
      }
      setStep("done");
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-[#0b0b0e] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-[#121216] p-8 shadow-2xl space-y-6">
        <FinSightLogo size="lg" lightText />

        {step === "request" && (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div>
              <h1 className="text-2xl font-bold">Recover Account</h1>
              <p className="text-sm text-zinc-400 mt-1">
                Enter your registered email to receive a 6-digit recovery code.
              </p>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-zinc-300">
                  Registered Email
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("jaraso@gmail.com");
                    setError("");
                    setNotFound(false);
                  }}
                  className="text-xs text-violet-400 hover:text-violet-300"
                >
                  Use Demo Email
                </button>
              </div>
              <Input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                  setNotFound(false);
                }}
                placeholder="jaraso@gmail.com"
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-900 bg-rose-950/40 px-3 py-2.5 text-sm text-rose-400 space-y-1">
                <p>{error}</p>
                {notFound && (
                  <p className="text-xs text-zinc-300">
                    New here?{" "}
                    <Link
                      href="/sign-up"
                      className="text-violet-400 hover:underline font-medium"
                    >
                      Create an account
                    </Link>{" "}
                    or try{" "}
                    <span className="font-mono text-zinc-200">
                      jaraso@gmail.com
                    </span>
                    .
                  </p>
                )}
              </div>
            )}

            <Button type="submit" className="w-full h-11" disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Send Recovery Code"
              )}
            </Button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h1 className="text-2xl font-bold">Set New Password</h1>
                <p className="text-sm text-zinc-400 mt-1">
                  Recovery for{" "}
                  <span className="text-white font-medium">{email}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep("request");
                  setError("");
                  setStatusMessage("");
                }}
                className="text-xs text-violet-400 hover:text-violet-300 shrink-0 mt-1"
              >
                Change email
              </button>
            </div>

            {emailSent ? (
              <div className="rounded-xl bg-violet-950/50 border border-violet-800 px-3.5 py-2.5 text-xs text-violet-200 flex items-start gap-2">
                <MailCheck className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
                <span>
                  We sent a 6-digit verification code to{" "}
                  <span className="font-semibold text-white">{email}</span>.
                  Check your inbox or spam folder.
                </span>
              </div>
            ) : (
              demoCode && (
                <div className="rounded-xl bg-emerald-950/50 border border-emerald-800 px-3.5 py-2.5 text-xs text-emerald-300 flex items-center justify-between gap-2">
                  <span>
                    Local Recovery Code:{" "}
                    <span className="font-mono font-bold text-sm">
                      {demoCode}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCode(demoCode)}
                    className="text-emerald-200 underline hover:text-white font-medium"
                  >
                    Auto-fill
                  </button>
                </div>
              )
            )}

            {statusMessage && (
              <p className="text-xs text-emerald-400">{statusMessage}</p>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-zinc-300">
                  6-Digit Code
                </label>
                <button
                  type="button"
                  disabled={resending}
                  onClick={() => requestCode(email, true)}
                  className="inline-flex items-center gap-1 text-xs text-violet-400 hover:text-violet-300 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${resending ? "animate-spin" : ""}`}
                  />
                  Resend code
                </button>
              </div>
              <Input
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                required
                className="bg-[#1c1c21] border-zinc-700 text-white font-mono tracking-[0.35em] text-center text-base"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-zinc-300">
                  New Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-white"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Show
                    </>
                  )}
                </button>
              </div>
              <Input
                type={showPasswords ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">
                Confirm New Password
              </label>
              <Input
                type={showPasswords ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                minLength={8}
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>

            {error && (
              <p className="text-sm text-rose-400 bg-rose-950/40 border border-rose-900 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full h-11" disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Reset Password"
              )}
            </Button>
          </form>
        )}

        {step === "done" && (
          <div className="text-center space-y-4 py-4">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
            <h1 className="text-2xl font-bold">Password Updated</h1>
            <p className="text-sm text-zinc-400">
              Password for <span className="text-white">{email}</span> has been
              reset. You can now sign in with your new credentials.
            </p>
            <Link href="/sign-in" className="block">
              <Button className="w-full h-11">Go to Sign In</Button>
            </Link>
          </div>
        )}

        <Link
          href="/sign-in"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>
      </div>
    </main>
  );
}
