"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { FinSightLogo } from "@/components/FinSightLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SignUpPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    address1: "",
    city: "",
    state: "",
    postalCode: "",
    dateOfBirth: "2001-01-15",
    ssn: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateField = (key: keyof typeof form, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign up failed.");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error during registration.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-[#0b0b0e] text-white flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-2xl rounded-3xl border border-zinc-800 bg-[#121216] p-8 sm:p-10 shadow-2xl">
        <div className="mb-6">
          <FinSightLogo size="lg" lightText />
        </div>

        <h1 className="text-3xl font-bold tracking-tight">Sign Up</h1>
        <p className="text-zinc-400 text-sm mt-1.5 mb-6">
          Create your encrypted FinSight account to link banks, track spending, and set goals.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">First Name</label>
              <Input
                value={form.firstName}
                onChange={(e) => updateField("firstName", e.target.value)}
                placeholder="ex: John"
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">Last Name</label>
              <Input
                value={form.lastName}
                onChange={(e) => updateField("lastName", e.target.value)}
                placeholder="ex: Doe"
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-zinc-300 mb-1.5 block">Address</label>
            <Input
              value={form.address1}
              onChange={(e) => updateField("address1", e.target.value)}
              placeholder="Enter your specific address"
              required
              className="bg-[#1c1c21] border-zinc-700 text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">City</label>
              <Input
                value={form.city}
                onChange={(e) => updateField("city", e.target.value)}
                placeholder="ex: Hyderabad"
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">State</label>
              <Input
                value={form.state}
                onChange={(e) => updateField("state", e.target.value)}
                placeholder="ex: TS / NY"
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">Postal Code</label>
              <Input
                value={form.postalCode}
                onChange={(e) => updateField("postalCode", e.target.value)}
                placeholder="ex: 501510"
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">Date of Birth</label>
              <Input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => updateField("dateOfBirth", e.target.value)}
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">
                SSN / Tax ID (Encrypted)
              </label>
              <Input
                value={form.ssn}
                onChange={(e) => updateField("ssn", e.target.value)}
                placeholder="ex: 1234"
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">Email</label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                placeholder="Enter your email"
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-300 mb-1.5 block">Password</label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => updateField("password", e.target.value)}
                placeholder="Minimum 8 characters"
                minLength={8}
                required
                className="bg-[#1c1c21] border-zinc-700 text-white"
              />
            </div>
          </div>

          {error && (
            <p className="text-sm text-rose-400 bg-rose-950/40 border border-rose-900 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <Button type="submit" size="lg" className="w-full h-11" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Encrypted Account...
              </>
            ) : (
              "Create Account"
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-zinc-400 mt-6">
          Already have an account?{" "}
          <Link href="/sign-in" className="text-violet-400 hover:text-violet-300 font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
