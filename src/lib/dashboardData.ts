import { generateFinancialInsights } from "./categorizer";
import { readDb, toPublicUser } from "./db";
import { User } from "@/types";
import type { DashboardPayload } from "@/components/FinSightApp";

export function buildDashboardPayload(user: User): DashboardPayload {
  const db = readDb();
  const bankAccounts = db.bankAccounts.filter((b) => b.userId === user.id);
  const transactions = db.transactions
    .filter((t) => t.userId === user.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const budgets = db.budgets
    .filter((b) => b.userId === user.id)
    .map((b) => {
      const spent = transactions
        .filter(
          (t) =>
            t.type === "debit" &&
            t.category.toLowerCase() === b.category.toLowerCase() &&
            new Date(t.date) >= monthStart
        )
        .reduce((sum, t) => sum + t.amount, 0);
      return {
        ...b,
        spentAmount: Number(spent.toFixed(2)),
        remainingAmount: Number((b.limitAmount - spent).toFixed(2)),
      };
    });

  const savingsGoals = db.savingsGoals.filter((g) => g.userId === user.id);
  const notifications = db.notifications
    .filter((n) => n.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const totalCurrentBalance = bankAccounts.reduce(
    (sum, b) => sum + b.currentBalance,
    0
  );

  const insights = generateFinancialInsights(
    transactions,
    db.budgets.filter((b) => b.userId === user.id),
    savingsGoals,
    totalCurrentBalance,
    user.currencyPreference ?? "INR"
  );

  return {
    user: toPublicUser(user),
    bankAccounts,
    transactions,
    budgets,
    savingsGoals,
    notifications,
    insights,
    totalCurrentBalance: Number(totalCurrentBalance.toFixed(2)),
    totalBanks: bankAccounts.length,
    serverTimestamp: new Date().toISOString(),
  };
}
