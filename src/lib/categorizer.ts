import { Budget, CurrencyCode, FinancialInsight, SavingsGoal, Transaction } from "@/types";
import { formatCurrency } from "./utils";

export const DEFAULT_CATEGORIES = [
  "Food and Dining",
  "Subscriptions",
  "Travel",
  "Shopping",
  "Bills & Utilities",
  "Savings",
  "Transfer",
  "Income",
  "Other",
];

export function autoCategorizeTransaction(
  merchantName: string,
  type: "debit" | "credit",
  note?: string
): string {
  if (type === "credit") {
    const text = `${merchantName} ${note ?? ""}`.toLowerCase();
    if (text.includes("transfer")) return "Transfer";
    if (text.includes("refund")) return "Shopping";
    return "Income";
  }

  const text = `${merchantName} ${note ?? ""}`.toLowerCase();
  if (
    text.includes("uber") ||
    text.includes("lyft") ||
    text.includes("airline") ||
    text.includes("flight") ||
    text.includes("delta") ||
    text.includes("united") ||
    text.includes("transit")
  ) {
    return "Travel";
  }
  if (
    text.includes("mcdonald") ||
    text.includes("starbucks") ||
    text.includes("chipotle") ||
    text.includes("coffee") ||
    text.includes("restaurant") ||
    text.includes("grocery") ||
    text.includes("whole foods") ||
    text.includes("food")
  ) {
    return "Food and Dining";
  }
  if (
    text.includes("netflix") ||
    text.includes("spotify") ||
    text.includes("icloud") ||
    text.includes("hulu") ||
    text.includes("subscription") ||
    text.includes("prime")
  ) {
    return "Subscriptions";
  }
  if (
    text.includes("sparkfun") ||
    text.includes("amazon") ||
    text.includes("target") ||
    text.includes("apple") ||
    text.includes("best buy")
  ) {
    return "Shopping";
  }
  if (
    text.includes("electric") ||
    text.includes("water") ||
    text.includes("internet") ||
    text.includes("verizon") ||
    text.includes("at&t") ||
    text.includes("rent") ||
    text.includes("bill")
  ) {
    return "Bills & Utilities";
  }
  if (text.includes("saving") || text.includes("goal") || text.includes("vault")) {
    return "Savings";
  }
  if (text.includes("transfer") || text.includes("dwolla") || text.includes("zelle")) {
    return "Transfer";
  }
  return "Other";
}

export function detectSuspiciousTransaction(
  amount: number,
  recentTransactions: Transaction[],
  availableBalance: number,
  currency: CurrencyCode = "INR"
): { suspicious: boolean; reason?: string } {
  if (amount > availableBalance * 0.9 && amount > 500) {
    return {
      suspicious: true,
      reason: "High-value transfer exceeding 90% of available balance",
    };
  }
  const debits = recentTransactions.filter((t) => t.type === "debit");
  if (debits.length >= 3) {
    const avg = debits.reduce((sum, t) => sum + t.amount, 0) / debits.length;
    if (amount > Math.max(avg * 6, 1500)) {
      return {
        suspicious: true,
        reason: `Unusually large amount compared to your average spend (${formatCurrency(avg, currency)})`,
      };
    }
  }
  return { suspicious: false };
}

export function generateFinancialInsights(
  transactions: Transaction[],
  budgets: Budget[],
  goals: SavingsGoal[],
  totalBalance: number,
  currency: CurrencyCode = "INR"
): FinancialInsight[] {
  const insights: FinancialInsight[] = [];
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  const recent = transactions.filter((t) => new Date(t.date) >= thirtyDaysAgo);
  const totalSpend = recent
    .filter((t) => t.type === "debit")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = recent
    .filter((t) => t.type === "credit")
    .reduce((sum, t) => sum + t.amount, 0);

  // Category spend breakdown
  const byCategory: Record<string, number> = {};
  for (const tx of recent) {
    if (tx.type === "debit") {
      byCategory[tx.category] = (byCategory[tx.category] ?? 0) + tx.amount;
    }
  }

  const topEntry = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  if (topEntry) {
    insights.push({
      id: "top-category",
      title: `Top Spending Category: ${topEntry[0]}`,
      description: `You spent ${formatCurrency(topEntry[1], currency)} on ${topEntry[0]} in the last 30 days (${totalSpend > 0 ? Math.round((topEntry[1] / totalSpend) * 100) : 0}% of total outflows).`,
      severity: "info",
      metric: formatCurrency(topEntry[1], currency),
    });
  }

  // Budget alerts
  for (const budget of budgets) {
    const spent = byCategory[budget.category] ?? 0;
    const ratio = budget.limitAmount > 0 ? spent / budget.limitAmount : 0;
    if (ratio >= 1) {
      insights.push({
        id: `budget-over-${budget.id}`,
        title: `${budget.category} Budget Exceeded`,
        description: `Spent ${formatCurrency(spent, currency)} of your ${formatCurrency(budget.limitAmount, currency)} limit. Consider trimming discretionary spend this week.`,
        severity: "warning",
        metric: `${Math.round(ratio * 100)}%`,
      });
    } else if (ratio >= 0.8) {
      insights.push({
        id: `budget-near-${budget.id}`,
        title: `Nearing ${budget.category} Budget Limit`,
        description: `You have ${formatCurrency(Math.max(0, budget.limitAmount - spent), currency)} left out of ${formatCurrency(budget.limitAmount, currency)}.`,
        severity: "warning",
        metric: `${Math.round(ratio * 100)}%`,
      });
    }
  }

  // Savings goals recommendation
  for (const goal of goals) {
    const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
    if (remaining === 0) {
      insights.push({
        id: `goal-done-${goal.id}`,
        title: `Goal Achieved: ${goal.name}`,
        description: `Congratulations! You reached your ${formatCurrency(goal.targetAmount, currency)} target.`,
        severity: "positive",
        metric: "100%",
      });
    } else {
      const daysLeft = Math.max(
        1,
        Math.ceil((new Date(goal.deadline).getTime() - now.getTime()) / 86400000)
      );
      const monthsLeft = Math.max(1, daysLeft / 30);
      const suggestedMonthly = remaining / monthsLeft;
      insights.push({
        id: `goal-pace-${goal.id}`,
        title: `Savings Pace for "${goal.name}"`,
        description: `Save roughly ${formatCurrency(suggestedMonthly, currency)}/month to reach your ${formatCurrency(goal.targetAmount, currency)} goal on time.`,
        severity: "info",
        metric: `${formatCurrency(suggestedMonthly, currency)}/mo`,
      });
    }
  }

  // Cash flow insight
  if (totalIncome > totalSpend) {
    insights.push({
      id: "cashflow-positive",
      title: "Positive Monthly Cash Flow",
      description: `Your 30-day inflows (${formatCurrency(totalIncome, currency)}) exceed outflows (${formatCurrency(totalSpend, currency)}) by ${formatCurrency(totalIncome - totalSpend, currency)}.`,
      severity: "positive",
      metric: `+${formatCurrency(totalIncome - totalSpend, currency)}`,
    });
  } else if (totalSpend > 0 && totalBalance < 200) {
    insights.push({
      id: "low-balance",
      title: "Low Combined Cash Cushion",
      description: `Your total balance is ${formatCurrency(totalBalance, currency)}. Consider transferring funds or pausing non-essential subscriptions.`,
      severity: "warning",
      metric: formatCurrency(totalBalance, currency),
    });
  }

  return insights.slice(0, 6);
}
