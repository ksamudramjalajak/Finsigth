"use client";

import React, { useState } from "react";
import { ArrowLeft, CheckCircle2, Landmark, Loader2, Search, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLAID_INSTITUTIONS, InstitutionOption } from "@/lib/institutions";
import { getCurrencyInfo } from "@/lib/utils";
import { AccountType, CurrencyCode } from "@/types";

interface ConnectBankModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBankConnected: () => void;
  currency?: CurrencyCode;
}

export function ConnectBankModal({
  open,
  onOpenChange,
  onBankConnected,
  currency = "INR",
}: ConnectBankModalProps) {
  const { symbol } = getCurrencyInfo(currency);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<InstitutionOption | null>(null);
  const [accountName, setAccountName] = useState("");
  const [accountType, setAccountType] = useState<AccountType>("checking");
  const [initialBalance, setInitialBalance] = useState("1250.00");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const filtered = PLAID_INSTITUTIONS.filter((inst) =>
    inst.name.toLowerCase().includes(search.toLowerCase()) ||
    inst.shortName.toLowerCase().includes(search.toLowerCase())
  );

  const resetAndClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSelected(null);
      setSearch("");
      setAccountName("");
      setError("");
      setSuccessMsg("");
    }
    onOpenChange(nextOpen);
  };

  const handleSelectInstitution = (inst: InstitutionOption) => {
    setSelected(inst);
    setAccountName(`${inst.name} Checking`);
    setError("");
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/banks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institutionId: selected.id,
          accountName: accountName.trim() || `${selected.name} Account`,
          type: accountType,
          initialBalance: Number(initialBalance || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not connect bank account.");
        setLoading(false);
        return;
      }

      setSuccessMsg(`${data.bankAccount.accountName} linked securely!`);
      setLoading(false);
      onBankConnected();
      setTimeout(() => {
        resetAndClose(false);
      }, 900);
    } catch {
      setError("Network error while linking account.");
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={resetAndClose}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-3.5 bg-muted/40">
          {selected ? (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          ) : (
            <span className="text-xs font-medium text-muted-foreground">Plaid Link</span>
          )}
          <div className="flex items-center gap-1.5 font-semibold text-sm">
            <Landmark className="h-4 w-4 text-primary" />
            <span>PLAID</span>
          </div>
          <div className="w-10" />
        </div>

        <div className="p-5">
          {!selected ? (
            <>
              <DialogHeader className="mb-4">
                <DialogTitle className="text-lg">Select your institution</DialogTitle>
                <DialogDescription>
                  Link a bank account securely to sync balances and transactions in real time.
                </DialogDescription>
              </DialogHeader>

              <div className="relative mb-4">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search bank or credit union..."
                  className="pl-9"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                {filtered.map((inst) => (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => handleSelectInstitution(inst)}
                    className="flex flex-col items-center justify-center rounded-xl border bg-background p-3.5 text-center transition-all hover:border-primary hover:shadow-sm"
                  >
                    <span
                      className="text-xs font-bold tracking-wide px-2 py-1 rounded-md text-white mb-1.5"
                      style={{ backgroundColor: inst.color }}
                    >
                      {inst.shortName}
                    </span>
                    <span className="text-[11px] text-muted-foreground truncate max-w-full">
                      {inst.url}
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                End-to-end 256-bit encrypted connection
              </div>
            </>
          ) : successMsg ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
              <p className="font-semibold text-base">{successMsg}</p>
              <p className="text-xs text-muted-foreground">
                Updating your FinSight dashboard...
              </p>
            </div>
          ) : (
            <form onSubmit={handleConnect} className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl border p-3 bg-muted/30">
                <div
                  className="h-10 w-10 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                  style={{ backgroundColor: selected.color }}
                >
                  {selected.shortName.slice(0, 4)}
                </div>
                <div>
                  <p className="text-sm font-semibold">{selected.name}</p>
                  <p className="text-xs text-muted-foreground">{selected.url}</p>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium mb-1.5 block">Account Name</label>
                <Input
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="e.g. Chase Total Checking"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium mb-1.5 block">Account Type</label>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as AccountType)}
                    className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="checking">Checking</option>
                    <option value="savings">Savings</option>
                    <option value="credit">Credit</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium mb-1.5 block">
                    Initial Balance ({symbol})
                  </label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                    required
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs text-destructive font-medium">{error}</p>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Linking Account...
                  </>
                ) : (
                  `Authorize & Link ${selected.name}`
                )}
              </Button>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
