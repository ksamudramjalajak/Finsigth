"use client";

import React, { useState } from "react";
import { Check, Copy, Wifi } from "lucide-react";
import { BankAccount, CurrencyCode } from "@/types";
import { formatCurrency } from "@/lib/utils";

const THEME_GRADIENTS: Record<BankAccount["cardTheme"], string> = {
  purple: "from-violet-600 via-purple-600 to-fuchsia-600",
  blue: "from-blue-600 via-indigo-600 to-violet-600",
  emerald: "from-emerald-600 via-teal-600 to-cyan-600",
  slate: "from-slate-800 via-slate-700 to-zinc-800",
};

export function BankCard({
  account,
  userName,
  currency = "INR",
  showBalance = true,
  compact = false,
}: {
  account: BankAccount;
  userName: string;
  currency?: CurrencyCode;
  showBalance?: boolean;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(account.sharableId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="space-y-2">
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${
          THEME_GRADIENTS[account.cardTheme]
        } text-white shadow-lg ${compact ? "p-4 min-h-[152px]" : "p-5 min-h-[178px]"} flex flex-col justify-between`}
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-xl" />
        <div className="pointer-events-none absolute -bottom-10 left-8 h-28 w-28 rounded-full bg-white/10 blur-lg" />

        <div className="flex items-start justify-between relative z-10">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-white/80 font-medium">
              {account.institutionName}
            </p>
            <h4 className="font-semibold text-sm leading-tight mt-0.5">
              {account.accountName}
            </h4>
          </div>
          <Wifi className="h-4 w-4 rotate-90 text-white/90" />
        </div>

        {showBalance && (
          <div className="relative z-10 my-2">
            <p className="text-[11px] text-white/75">Current Balance</p>
            <p className="text-xl font-bold tracking-tight">
              {formatCurrency(account.currentBalance, currency)}
            </p>
          </div>
        )}

        <div className="flex items-end justify-between relative z-10 text-xs">
          <div>
            <div className="flex items-center gap-3 text-white/80 text-[10px] uppercase tracking-wider mb-0.5">
              <span>{userName}</span>
              <span>{account.expiry}</span>
            </div>
            <p className="font-mono tracking-widest text-xs font-medium">
              •••• •••• •••• {account.mask}
            </p>
          </div>
          <span className="font-bold italic tracking-wider text-sm bg-white/20 px-2 py-0.5 rounded">
            VISA
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleCopy}
        className="w-full flex items-center justify-between rounded-lg border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        title="Copy Plaid Sharable ID for Payment Transfers"
      >
        <span className="truncate font-mono">{account.sharableId}</span>
        <span className="inline-flex items-center gap-1 font-medium text-primary shrink-0 ml-2">
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-500" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy ID
            </>
          )}
        </span>
      </button>
    </div>
  );
}
