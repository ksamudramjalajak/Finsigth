"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Tag } from "lucide-react";
import { BankAccount, CurrencyCode, Transaction } from "@/types";
import { DEFAULT_CATEGORIES } from "@/lib/categorizer";
import { formatCurrency, formatDateTime, getCategoryColor, getCurrencyInfo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function TransactionDetailModal({
  transaction,
  categories,
  currency = "INR",
  onClose,
  onUpdated,
}: {
  transaction: Transaction | null;
  categories: string[];
  currency?: CurrencyCode;
  onClose: () => void;
  onUpdated: () => void;
}) {
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (transaction) {
      setCategory(transaction.category);
      setNote(transaction.note || "");
    }
  }, [transaction]);

  if (!transaction) return null;

  const allCategories = Array.from(new Set([...DEFAULT_CATEGORIES, ...categories]));
  const catStyle = getCategoryColor(category || transaction.category);
  const { dateTime } = formatDateTime(transaction.date);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: transaction.id,
          category,
          note,
        }),
      });
      if (res.ok) {
        onUpdated();
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(transaction)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span>Transaction Details</span>
            {transaction.isFraudFlagged && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-xs font-medium">
                <AlertTriangle className="h-3.5 w-3.5" />
                Flagged
              </span>
            )}
          </DialogTitle>
          <DialogDescription>
            Inspect metadata or recategorize this transaction.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border bg-muted/30 p-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Merchant</span>
            <span className="font-semibold">{transaction.name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Amount</span>
            <span
              className={`font-bold text-base ${
                transaction.type === "credit" ? "text-emerald-600" : "text-foreground"
              }`}
            >
              {transaction.type === "credit" ? "+" : "-"}
              {formatCurrency(transaction.amount, currency)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Date & Time</span>
            <span>{dateTime}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Channel</span>
            <span className="capitalize">{transaction.paymentChannel}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Status</span>
            <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {transaction.status}
            </span>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs font-medium mb-1.5 flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-primary" />
              Category
            </label>
            <div className="flex items-center gap-2">
              <span className={`h-3 w-3 rounded-full shrink-0 ${catStyle.dot}`} />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium mb-1.5 block">Notes</label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add personal note..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function NewTransactionModal({
  open,
  onOpenChange,
  banks,
  categories,
  currency = "INR",
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  banks: BankAccount[];
  categories: string[];
  currency?: CurrencyCode;
  onCreated: () => void;
}) {
  const { symbol } = getCurrencyInfo(currency);
  const [bankAccountId, setBankAccountId] = useState(banks[0]?.id || "");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"debit" | "credit">("debit");
  const [category, setCategory] = useState("");
  const [paymentChannel, setPaymentChannel] = useState<"online" | "in store" | "ach">("online");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (banks.length > 0 && !bankAccountId) {
      setBankAccountId(banks[0].id);
    }
  }, [banks, bankAccountId]);

  const allCategories = Array.from(new Set([...DEFAULT_CATEGORIES, ...categories]));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankAccountId: bankAccountId || banks[0]?.id,
          name,
          amount: Number(amount),
          type,
          category: category || undefined,
          paymentChannel,
          note: note || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to record transaction.");
        setLoading(false);
        return;
      }
      setName("");
      setAmount("");
      setCategory("");
      setNote("");
      setLoading(false);
      onCreated();
      onOpenChange(false);
    } catch {
      setError("Network error.");
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Record Transaction</DialogTitle>
          <DialogDescription>
            Simulate a real-time deposit, withdrawal, or card purchase. Leave category blank to auto-categorize.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="text-xs font-medium mb-1 block">Account</label>
            <select
              value={bankAccountId || banks[0]?.id || ""}
              onChange={(e) => setBankAccountId(e.target.value)}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            >
              {banks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.accountName} ({formatCurrency(b.currentBalance, currency)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1 block">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as "debit" | "credit")}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="debit">Expense / Withdrawal</option>
                <option value="credit">Deposit / Income</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block">Amount ({symbol})</label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="25.00"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium mb-1 block">Merchant / Description</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Starbucks, Uber, Payroll Deposit"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1 block">
                Category (Optional)
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Auto-detect</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1 block">Channel</label>
              <select
                value={paymentChannel}
                onChange={(e) =>
                  setPaymentChannel(e.target.value as "online" | "in store" | "ach")
                }
                className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="online">Online</option>
                <option value="in store">In Store</option>
                <option value="ach">ACH / Direct</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium mb-1 block">Note (Optional)</label>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Coffee with team"
            />
          </div>

          {error && <p className="text-xs text-destructive font-medium">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit Transaction"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
