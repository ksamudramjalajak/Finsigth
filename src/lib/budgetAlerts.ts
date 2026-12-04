import { CurrencyCode, FinSightDatabase } from "@/types";
import { generateId } from "./db";
import { formatCurrency } from "./utils";

export function evaluateBudgetAndBalanceAlerts(
  draft: FinSightDatabase,
  userId: string,
  category: string,
  bankAccountId: string,
  currency: CurrencyCode = "INR"
): void {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const matchingBudget = draft.budgets.find(
    (b) =>
      b.userId === userId &&
      b.category.toLowerCase() === category.toLowerCase()
  );

  if (matchingBudget) {
    const spentThisMonth = draft.transactions
      .filter(
        (t) =>
          t.userId === userId &&
          t.type === "debit" &&
          t.category.toLowerCase() === category.toLowerCase() &&
          new Date(t.date) >= monthStart
      )
      .reduce((sum, t) => sum + t.amount, 0);

    const ratio = matchingBudget.limitAmount > 0 ? spentThisMonth / matchingBudget.limitAmount : 0;
    if (ratio >= 1) {
      draft.notifications.unshift({
        id: generateId("notif"),
        userId,
        title: `Budget Exceeded: ${matchingBudget.category}`,
        message: `You have spent ${formatCurrency(spentThisMonth, currency)} against your ${formatCurrency(matchingBudget.limitAmount, currency)} limit.`,
        type: "budget",
        read: false,
        createdAt: now.toISOString(),
      });
    } else if (ratio >= 0.8) {
      draft.notifications.unshift({
        id: generateId("notif"),
        userId,
        title: `Approaching Budget Limit: ${matchingBudget.category}`,
        message: `${Math.round(ratio * 100)}% used (${formatCurrency(matchingBudget.limitAmount - spentThisMonth, currency)} left).`,
        type: "budget",
        read: false,
        createdAt: now.toISOString(),
      });
    }
  }

  const bank = draft.bankAccounts.find((b) => b.id === bankAccountId && b.userId === userId);
  if (bank && bank.currentBalance < 50) {
    draft.notifications.unshift({
      id: generateId("notif"),
      userId,
      title: `Low Balance Alert: ${bank.accountName}`,
      message: `Your ${bank.accountName} balance dropped to ${formatCurrency(bank.currentBalance, currency)}.`,
      type: "balance",
      read: false,
      createdAt: now.toISOString(),
    });
  }
}
