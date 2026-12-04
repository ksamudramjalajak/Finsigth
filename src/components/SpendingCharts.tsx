"use client";

import React, { useMemo, useState } from "react";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import { CurrencyCode, FinancialInsight, Transaction } from "@/types";
import { formatCurrency, getCategoryColor } from "@/lib/utils";
import { AlertCircle, CheckCircle2, Info, TrendingDown, TrendingUp } from "lucide-react";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

type DatePreset = "7d" | "30d" | "90d" | "custom";

export function SpendingCharts({
  transactions,
  insights,
  currency = "INR",
  compact = false,
}: {
  transactions: Transaction[];
  insights: FinancialInsight[];
  currency?: CurrencyCode;
  compact?: boolean;
}) {
  const [preset, setPreset] = useState<DatePreset>("30d");
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  const filteredTransactions = useMemo(() => {
    const now = new Date();
    if (preset === "custom") {
      const start = new Date(customStart);
      const end = new Date(customEnd);
      end.setHours(23, 59, 59, 999);
      return transactions.filter((t) => {
        const d = new Date(t.date);
        return d >= start && d <= end;
      });
    }
    const days = preset === "7d" ? 7 : preset === "30d" ? 30 : 90;
    const cutoff = new Date(now.getTime() - days * 86400000);
    return transactions.filter((t) => new Date(t.date) >= cutoff);
  }, [transactions, preset, customStart, customEnd]);

  const { categoryTotals, totalDebit, totalCredit, dailyBuckets } = useMemo(() => {
    const cats: Record<string, number> = {};
    const buckets: Record<string, { debit: number; credit: number }> = {};
    let debit = 0;
    let credit = 0;

    for (const tx of filteredTransactions) {
      const dayKey = new Date(tx.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      if (!buckets[dayKey]) {
        buckets[dayKey] = { debit: 0, credit: 0 };
      }

      if (tx.type === "debit") {
        debit += tx.amount;
        cats[tx.category] = (cats[tx.category] ?? 0) + tx.amount;
        buckets[dayKey].debit += tx.amount;
      } else {
        credit += tx.amount;
        buckets[dayKey].credit += tx.amount;
      }
    }

    return {
      categoryTotals: Object.entries(cats).sort((a, b) => b[1] - a[1]),
      totalDebit: debit,
      totalCredit: credit,
      dailyBuckets: Object.entries(buckets).slice(-10),
    };
  }, [filteredTransactions]);

  const doughnutData = {
    labels:
      categoryTotals.length > 0
        ? categoryTotals.map(([cat]) => cat)
        : ["No Spending"],
    datasets: [
      {
        data:
          categoryTotals.length > 0
            ? categoryTotals.map(([, val]) => Number(val.toFixed(2)))
            : [1],
        backgroundColor:
          categoryTotals.length > 0
            ? categoryTotals.map(([cat]) => getCategoryColor(cat).hex)
            : ["#e2e8f0"],
        borderWidth: 0,
      },
    ],
  };

  const barData = {
    labels: dailyBuckets.map(([day]) => day),
    datasets: [
      {
        label: "Spending",
        data: dailyBuckets.map(([, v]) => Number(v.debit.toFixed(2))),
        backgroundColor: "#8b5cf6",
        borderRadius: 6,
      },
      {
        label: "Income",
        data: dailyBuckets.map(([, v]) => Number(v.credit.toFixed(2))),
        backgroundColor: "#10b981",
        borderRadius: 6,
      },
    ],
  };

  return (
    <div className="space-y-5">
      {/* Filters Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">Spending Overview</h3>
          <p className="text-xs text-muted-foreground">
            Track category distribution and income vs. outflows across custom timeframes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["7d", "30d", "90d", "custom"] as DatePreset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPreset(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                preset === p
                  ? "finsight-gradient-btn text-white border-transparent"
                  : "bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {p === "7d"
                ? "This Week"
                : p === "30d"
                ? "Last 30 Days"
                : p === "90d"
                ? "90 Days"
                : "Custom"}
            </button>
          ))}
        </div>
      </div>

      {preset === "custom" && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">From:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-md border bg-background px-2 py-1"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">To:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-md border bg-background px-2 py-1"
            />
          </div>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total Outflows</span>
            <TrendingDown className="h-4 w-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold mt-1">{formatCurrency(totalDebit, currency)}</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Total Inflows</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold mt-1 text-emerald-600">
            {formatCurrency(totalCredit, currency)}
          </p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Net Cash Flow</span>
          </div>
          <p
            className={`text-2xl font-bold mt-1 ${
              totalCredit - totalDebit >= 0 ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {totalCredit - totalDebit >= 0 ? "+" : "-"}
            {formatCurrency(Math.abs(totalCredit - totalDebit), currency)}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border bg-card p-5">
          <h4 className="font-semibold text-sm mb-4">Spending by Category</h4>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="w-[180px] h-[180px] shrink-0">
              <Doughnut
                data={doughnutData}
                options={{
                  cutout: "65%",
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
            <div className="flex-1 w-full space-y-2.5">
              {categoryTotals.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No spending transactions in this range.
                </p>
              ) : (
                categoryTotals.map(([cat, val]) => {
                  const style = getCategoryColor(cat);
                  const pct = totalDebit > 0 ? Math.round((val / totalDebit) * 100) : 0;
                  return (
                    <div key={cat} className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                        {cat}
                      </span>
                      <span className="font-semibold">
                        {formatCurrency(val, currency)}{" "}
                        <span className="text-muted-foreground font-normal">({pct}%)</span>
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-5">
          <h4 className="font-semibold text-sm mb-4">Daily Cash Flow Activity</h4>
          <div className="h-[200px]">
            <Bar
              data={barData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: "bottom",
                    labels: { boxWidth: 10, font: { size: 11 } },
                  },
                },
                scales: {
                  y: { beginAtZero: true },
                },
              }}
            />
          </div>
        </div>
      </div>

      {!compact && insights.length > 0 && (
        <div className="rounded-2xl border bg-card p-5 space-y-3">
          <h4 className="font-semibold text-sm">Personalized Financial Planning Insights</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="flex items-start gap-3 rounded-xl border bg-muted/30 p-3.5"
              >
                {ins.severity === "warning" ? (
                  <AlertCircle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                ) : ins.severity === "positive" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">{ins.title}</p>
                    {ins.metric && (
                      <span className="text-[11px] font-bold text-primary">
                        {ins.metric}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{ins.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
