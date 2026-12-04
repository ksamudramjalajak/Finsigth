"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { BankAccount, CurrencyCode } from "@/types";
import { formatCurrency, getCurrencyInfo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function TransferFundsView({
  banks,
  currency = "INR",
  onTransferComplete,
}: {
  banks: BankAccount[];
  currency?: CurrencyCode;
  onTransferComplete: () => void;
}) {
  const { symbol } = getCurrencyInfo(currency);
  const [senderBankId, setSenderBankId] = useState(banks[0]?.id || "");
  const [note, setNote] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [sharableId, setSharableId] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (banks.length > 0 && !senderBankId) {
      setSenderBankId(banks[0].id);
    }
  }, [banks, senderBankId]);

  const fillDemoRecipient = () => {
    setRecipientEmail("alex@finsight.app");
    setSharableId("fs_citi_alex_4410");
    if (!amount) setAmount("25.00");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderBankId: senderBankId || banks[0]?.id,
          recipientEmail,
          sharableId,
          amount: Number(amount),
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Transfer failed.");
        setLoading(false);
        return;
      }

      setSuccess(
        `Successfully transferred ${formatCurrency(Number(amount), currency)} to ${recipientEmail}${
          data.internalSettled ? " (settled instantly)" : ""
        }.`
      );
      setAmount("");
      setNote("");
      setLoading(false);
      onTransferComplete();
    } catch {
      setError("Network error while processing transfer.");
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Payment Transfer</h2>
        <p className="text-sm text-muted-foreground">
          Please provide any specific details or notes related to the payment transfer
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border bg-card p-6 space-y-6 shadow-xs"
      >
        {/* Select Source Bank */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start border-b pb-5">
          <div>
            <h4 className="text-sm font-semibold">Select Source Bank</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Select the bank account you want to transfer funds from
            </p>
          </div>
          <div className="md:col-span-2">
            <select
              value={senderBankId || banks[0]?.id || ""}
              onChange={(e) => setSenderBankId(e.target.value)}
              className="flex h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm font-medium"
            >
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.accountName} — {formatCurrency(b.availableBalance, currency)} ({b.sharableId})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Transfer Note */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start border-b pb-5">
          <div>
            <h4 className="text-sm font-semibold">Transfer Note (Optional)</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Please provide any additional information or instructions related to the transfer
            </p>
          </div>
          <div className="md:col-span-2">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Write a short note here"
              className="flex w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        {/* Bank account details */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-base font-semibold">Bank account details</h4>
              <p className="text-xs text-muted-foreground">
                Enter the bank account details of the recipient
              </p>
            </div>
            <button
              type="button"
              onClick={fillDemoRecipient}
              className="text-xs font-medium text-primary hover:underline"
            >
              Fill Demo Recipient (Alex Morgan)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
            <label className="text-sm font-medium">Recipient&apos;s Email Address</label>
            <div className="md:col-span-2">
              <Input
                type="email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="ex: johndoe@gmail.com"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
            <label className="text-sm font-medium">
              Receiver&apos;s Plaid Sharable Id
            </label>
            <div className="md:col-span-2">
              <Input
                value={sharableId}
                onChange={(e) => setSharableId(e.target.value)}
                placeholder="Enter the public account number (e.g. fs_citi_alex_4410)"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
            <label className="text-sm font-medium">Amount ({symbol})</label>
            <div className="md:col-span-2">
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="ex: 5.00"
                required
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 dark:border-emerald-800 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <Button type="submit" size="lg" className="w-full h-11" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing Transfer...
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Transfer Funds
            </>
          )}
        </Button>
      </form>
    </div>
  );
}
