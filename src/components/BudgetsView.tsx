"use client";

import React, { useState } from "react";
import { AlertTriangle, Loader2, Plus, Trash2 } from "lucide-react";
import { Budget, CurrencyCode } from "@/types";
import { DEFAULT_CATEGORIES } from "@/lib/categorizer";
import { formatCurrency, getCurrencyInfo } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";

export interface EnrichedBudget extends Budget {
  spentAmount: number;
  remainingAmount: number;
}

const COLOR_MAP: Record<
  Budget["color"],
  { indicator: string; badge: string }
> = {
  blue: {
    indicator: "bg-blue-500",
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
  },
  pink: {
    indicator: "bg-pink-500",
    badge: "bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300",
  },
  green: {
    indicator: "bg-emerald-500",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  purple: {
    indicator: "bg-violet-500",
    badge: "bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
  },
  amber: {
    indicator: "bg-amber-500",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  },
};

export function BudgetsView({
  budgets,
  customCategories,
  currency = "INR",
  onChanged,
}: {
  budgets: EnrichedBudget[];
  customCategories: string[];
  currency?: CurrencyCode;
  onChanged: () => void;
}) {
  const { symbol } = getCurrencyInfo(currency);
  const [category, setCategory] = useState("Food and Dining");
  const [limitAmount, setLimitAmount] = useState("250");
  const [period, setPeriod] = useState<"monthly" | "custom">("monthly");
  const [color, setColor] = useState<Budget["color"]>("purple");
  const [loading, setLoading] = useState(false);

  const allCategories = Array.from(
    new Set([...DEFAULT_CATEGORIES.filter((c) => c !== "Income"), ...customCategories])
  );

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          limitAmount: Number(limitAmount),
          period,
          color,
        }),
      });
      if (res.ok) {
        onChanged();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/budgets?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    onChanged();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Budget Management</h2>
        <p className="text-sm text-muted-foreground">
          Create monthly or custom spending caps and receive automatic alerts when approaching limits.
        </p>
      </div>

      {/* Add / Update Budget Form */}
      <form
        onSubmit={handleSaveBudget}
        className="rounded-2xl border bg-card p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <div className="sm:col-span-2">
          <label className="text-xs font-medium mb-1 block">Category</label>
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

        <div>
          <label className="text-xs font-medium mb-1 block">Limit ({symbol})</label>
          <Input
            type="number"
            min="1"
            step="1"
            value={limitAmount}
            onChange={(e) => setLimitAmount(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="text-xs font-medium mb-1 block">Period & Color</label>
          <div className="flex gap-2">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as "monthly" | "custom")}
              className="flex h-10 w-full rounded-lg border border-input bg-background px-2 text-xs"
            >
              <option value="monthly">Monthly</option>
              <option value="custom">Custom</option>
            </select>
            <select
              value={color}
              onChange={(e) => setColor(e.target.value as Budget["color"])}
              className="flex h-10 rounded-lg border border-input bg-background px-2 text-xs"
            >
              <option value="purple">Purple</option>
              <option value="blue">Blue</option>
              <option value="pink">Pink</option>
              <option value="green">Green</option>
              <option value="amber">Amber</option>
            </select>
          </div>
        </div>

        <Button type="submit" disabled={loading} className="h-10">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Save Budget
            </>
          )}
        </Button>
      </form>

      {/* Budget Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {budgets.map((b) => {
          const pct =
            b.limitAmount > 0 ? Math.round((b.spentAmount / b.limitAmount) * 100) : 0;
          const isOver = b.remainingAmount < 0;
          const isNear = !isOver && pct >= 80;
          const theme = COLOR_MAP[b.color] || COLOR_MAP.purple;

          return (
            <div key={b.id} className="rounded-2xl border bg-card p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${theme.badge}`}
                  >
                    {b.category}
                  </span>
                  <p className="text-xs text-muted-foreground capitalize mt-1">
                    {b.period} budget
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(b.id)}
                  className="text-muted-foreground hover:text-destructive p-1"
                  title="Delete budget"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-baseline justify-between">
                <p className="text-lg font-bold">
                  {formatCurrency(b.spentAmount, currency)}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    of {formatCurrency(b.limitAmount, currency)}
                  </span>
                </p>
                <span
                  className={`text-xs font-semibold ${
                    isOver
                      ? "text-rose-600"
                      : isNear
                      ? "text-amber-600"
                      : "text-emerald-600"
                  }`}
                >
                  {isOver
                    ? `${formatCurrency(Math.abs(b.remainingAmount), currency)} over`
                    : `${formatCurrency(b.remainingAmount, currency)} left`}
                </span>
              </div>

              <Progress
                value={Math.min(100, pct)}
                indicatorClassName={
                  isOver ? "bg-rose-500" : isNear ? "bg-amber-500" : theme.indicator
                }
              />

              {(isOver || isNear) && (
                <div
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                    isOver
                      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                      : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                  }`}
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {isOver
                    ? "Budget exceeded! Review recent transactions in this category."
                    : `You've used ${pct}% of your ${b.category} budget.`}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
