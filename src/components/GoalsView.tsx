"use client";

import React, { useState } from "react";
import { ArrowUpRight, Loader2, Plus, Target, Trash2 } from "lucide-react";
import { BankAccount, CurrencyCode, SavingsGoal } from "@/types";
import { formatCurrency, getCurrencyInfo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

export function GoalsView({
  goals,
  banks,
  currency = "INR",
  onChanged,
}: {
  goals: SavingsGoal[];
  banks: BankAccount[];
  currency?: CurrencyCode;
  onChanged: () => void;
}) {
  const { symbol } = getCurrencyInfo(currency);
  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("1000");
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 120);
    return d.toISOString().slice(0, 10);
  });
  const [category, setCategory] = useState("Travel");
  const [creating, setCreating] = useState(false);

  const [contribGoalId, setContribGoalId] = useState<string | null>(null);
  const [contribBankId, setContribBankId] = useState(banks[0]?.id || "");
  const [contribAmount, setContribAmount] = useState("50");
  const [contribError, setContribError] = useState("");
  const [contributing, setContributing] = useState(false);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          targetAmount: Number(targetAmount),
          deadline,
          category,
        }),
      });
      if (res.ok) {
        setName("");
        onChanged();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleContribute = async (e: React.FormEvent, goalId: string) => {
    e.preventDefault();
    setContributing(true);
    setContribError("");
    try {
      const res = await fetch("/api/goals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goalId,
          bankAccountId: contribBankId || banks[0]?.id,
          amount: Number(contribAmount),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setContribError(data.error || "Contribution failed.");
        setContributing(false);
        return;
      }
      setContribGoalId(null);
      setContributing(false);
      onChanged();
    } catch {
      setContribError("Network error.");
      setContributing(false);
    }
  };

  const handleDeleteGoal = async (id: string) => {
    await fetch(`/api/goals?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    onChanged();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Savings Goals</h2>
        <p className="text-sm text-muted-foreground">
          Set financial targets, track progress in real time, and contribute directly from linked accounts.
        </p>
      </div>

      {/* Create Goal Form */}
      <form
        onSubmit={handleCreateGoal}
        className="rounded-2xl border bg-card p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div className="sm:col-span-2">
          <label className="text-xs font-medium mb-1 block">Goal Name</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`e.g. Save ${symbol}50,000 for a vacation`}
            required
          />
        </div>
        <div>
          <label className="text-xs font-medium mb-1 block">Target ({symbol})</label>
          <Input
            type="number"
            min="10"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="text-xs font-medium mb-1 block">Target Date</label>
          <Input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            required
          />
        </div>
        <Button type="submit" disabled={creating} className="h-10">
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Add Goal
            </>
          )}
        </Button>
      </form>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {goals.map((g) => {
          const pct = Math.min(
            100,
            g.targetAmount > 0 ? Math.round((g.currentAmount / g.targetAmount) * 100) : 0
          );
          const remaining = Math.max(0, g.targetAmount - g.currentAmount);
          const daysLeft = Math.max(
            1,
            Math.ceil((new Date(g.deadline).getTime() - Date.now()) / 86400000)
          );
          const recommendedMonthly = remaining / Math.max(1, daysLeft / 30);

          return (
            <div key={g.id} className="rounded-2xl border bg-card p-5 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <Target className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-base">{g.name}</h4>
                    <p className="text-xs text-muted-foreground">
                      Target by {g.deadline} ({daysLeft} days left)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteGoal(g.id)}
                  className="text-muted-foreground hover:text-destructive p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-primary">
                    {formatCurrency(g.currentAmount, currency)}
                  </span>
                  <span className="text-muted-foreground">
                    Goal: {formatCurrency(g.targetAmount, currency)} ({pct}%)
                  </span>
                </div>
                <Progress value={pct} indicatorClassName="bg-emerald-500" />
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted/40 rounded-lg px-3 py-2">
                <span>
                  {remaining === 0
                    ? "Target reached!"
                    : `Recommended: ${formatCurrency(recommendedMonthly, currency)}/mo`}
                </span>
                {remaining > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setContribGoalId(contribGoalId === g.id ? null : g.id);
                      setContribBankId(banks[0]?.id || "");
                      setContribError("");
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                  >
                    Contribute
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {contribGoalId === g.id && (
                <form
                  onSubmit={(e) => handleContribute(e, g.id)}
                  className="border-t pt-3 space-y-2.5"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={contribBankId || banks[0]?.id || ""}
                      onChange={(e) => setContribBankId(e.target.value)}
                      className="h-9 rounded-lg border border-input bg-background px-2 text-xs"
                    >
                      {banks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.accountName} ({formatCurrency(b.availableBalance, currency)})
                        </option>
                      ))}
                    </select>
                    <Input
                      type="number"
                      min="1"
                      step="0.01"
                      value={contribAmount}
                      onChange={(e) => setContribAmount(e.target.value)}
                      placeholder="Amount"
                      className="h-9 text-xs"
                      required
                    />
                  </div>
                  {contribError && (
                    <p className="text-xs text-destructive">{contribError}</p>
                  )}
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setContribGoalId(null)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={contributing}>
                      {contributing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        "Transfer to Goal"
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
