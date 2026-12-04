import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserRecord } from "@/lib/auth";
import { generateId, readDb, updateDb } from "@/lib/db";
import { formatCurrency } from "@/lib/utils";

const createGoalSchema = z.object({
  name: z.string().min(2).max(60),
  targetAmount: z.number().positive().max(10000000),
  currentAmount: z.number().min(0).max(10000000).default(0),
  deadline: z.string().min(4),
  category: z.string().min(2).max(40).default("General"),
});

const contributeSchema = z.object({
  goalId: z.string().min(1),
  bankAccountId: z.string().min(1),
  amount: z.number().positive().max(500000),
});

export async function GET() {
  const user = getAuthenticatedUserRecord();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  return NextResponse.json({
    savingsGoals: db.savingsGoals.filter((g) => g.userId === user.id),
  });
}

export async function POST(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createGoalSchema.safeParse({
      ...body,
      targetAmount: Number(body.targetAmount),
      currentAmount: Number(body.currentAmount ?? 0),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid savings goal." },
        { status: 400 }
      );
    }

    const goal = updateDb((draft) => {
      const created = {
        id: generateId("goal"),
        userId: user.id,
        name: parsed.data.name.trim(),
        targetAmount: Number(parsed.data.targetAmount.toFixed(2)),
        currentAmount: Number(parsed.data.currentAmount.toFixed(2)),
        deadline: parsed.data.deadline,
        category: parsed.data.category.trim(),
        createdAt: new Date().toISOString(),
      };
      draft.savingsGoals.push(created);
      draft.notifications.unshift({
        id: generateId("notif"),
        userId: user.id,
        title: "Savings Goal Created",
        message: `New goal "${created.name}" for ${formatCurrency(created.targetAmount, user.currencyPreference ?? "INR")} added.`,
        type: "goal",
        read: false,
        createdAt: new Date().toISOString(),
      });
      return created;
    });

    return NextResponse.json({ goal }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create goal." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = contributeSchema.safeParse({
      ...body,
      amount: Number(body.amount),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contribution." },
        { status: 400 }
      );
    }

    const outcome = updateDb((draft) => {
      const goal = draft.savingsGoals.find(
        (g) => g.id === parsed.data.goalId && g.userId === user.id
      );
      if (!goal) return { error: "Savings goal not found." };

      const bank = draft.bankAccounts.find(
        (b) => b.id === parsed.data.bankAccountId && b.userId === user.id
      );
      if (!bank) return { error: "Source bank account not found." };

      const amount = Number(parsed.data.amount.toFixed(2));
      if (bank.availableBalance < amount) {
        return { error: "Insufficient balance in selected bank account." };
      }

      bank.currentBalance = Number((bank.currentBalance - amount).toFixed(2));
      bank.availableBalance = Number((bank.availableBalance - amount).toFixed(2));
      goal.currentAmount = Number((goal.currentAmount + amount).toFixed(2));

      const nowIso = new Date().toISOString();
      draft.transactions.unshift({
        id: generateId("tx"),
        userId: user.id,
        bankAccountId: bank.id,
        name: `Savings Goal: ${goal.name}`,
        amount,
        type: "debit",
        status: "Success",
        category: "Savings",
        date: nowIso,
        paymentChannel: "transfer",
        note: `Contribution to ${goal.name}`,
      });

      const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
      const currency = user.currencyPreference ?? "INR";
      draft.notifications.unshift({
        id: generateId("notif"),
        userId: user.id,
        title: pct >= 100 ? `Goal Reached: ${goal.name}!` : `Saved toward ${goal.name}`,
        message: `Added ${formatCurrency(amount, currency)} from ${bank.accountName}. Progress: ${pct}% (${formatCurrency(goal.currentAmount, currency)} / ${formatCurrency(goal.targetAmount, currency)}).`,
        type: "goal",
        read: false,
        createdAt: nowIso,
      });

      return { goal };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: 400 });
    }
    return NextResponse.json(outcome);
  } catch {
    return NextResponse.json({ error: "Contribution failed." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing goal id" }, { status: 400 });

  updateDb((draft) => {
    draft.savingsGoals = draft.savingsGoals.filter(
      (g) => !(g.id === id && g.userId === user.id)
    );
  });
  return NextResponse.json({ ok: true });
}
