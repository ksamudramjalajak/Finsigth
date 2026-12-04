import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserRecord } from "@/lib/auth";
import { evaluateBudgetAndBalanceAlerts } from "@/lib/budgetAlerts";
import {
  autoCategorizeTransaction,
  detectSuspiciousTransaction,
} from "@/lib/categorizer";
import { generateId, readDb, updateDb } from "@/lib/db";
import { formatCurrency } from "@/lib/utils";

const createTxSchema = z.object({
  bankAccountId: z.string().min(1),
  name: z.string().min(2).max(80),
  amount: z.number().positive().max(500000),
  type: z.enum(["debit", "credit"]),
  category: z.string().optional(),
  note: z.string().max(240).optional(),
  paymentChannel: z.enum(["online", "in store", "transfer", "ach"]).optional(),
});

const patchTxSchema = z.object({
  id: z.string().min(1),
  category: z.string().min(1).max(50),
  note: z.string().max(240).optional(),
});

export async function GET(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const bankId = searchParams.get("bankId");
  const category = searchParams.get("category");
  const query = searchParams.get("q")?.trim().toLowerCase();

  const db = readDb();
  let txs = db.transactions
    .filter((t) => t.userId === user.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (bankId && bankId !== "all") {
    txs = txs.filter((t) => t.bankAccountId === bankId);
  }
  if (category && category !== "all") {
    txs = txs.filter((t) => t.category.toLowerCase() === category.toLowerCase());
  }
  if (query) {
    txs = txs.filter(
      (t) =>
        t.name.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        (t.note?.toLowerCase().includes(query) ?? false)
    );
  }

  return NextResponse.json({ transactions: txs });
}

export async function POST(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createTxSchema.safeParse({
      ...body,
      amount: Number(body.amount),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid transaction data." },
        { status: 400 }
      );
    }

    const result = updateDb((draft) => {
      const bank = draft.bankAccounts.find(
        (b) => b.id === parsed.data.bankAccountId && b.userId === user.id
      );
      if (!bank) {
        return { error: "Selected bank account not found." };
      }

      const amount = Number(parsed.data.amount.toFixed(2));
      if (parsed.data.type === "debit" && bank.availableBalance < amount) {
        return { error: "Insufficient balance in selected account." };
      }

      const currency = user.currencyPreference ?? "INR";
      const userTxs = draft.transactions.filter((t) => t.userId === user.id);
      const fraudCheck =
        parsed.data.type === "debit"
          ? detectSuspiciousTransaction(amount, userTxs, bank.availableBalance, currency)
          : { suspicious: false };

      if (parsed.data.type === "debit") {
        bank.currentBalance = Number((bank.currentBalance - amount).toFixed(2));
        bank.availableBalance = Number((bank.availableBalance - amount).toFixed(2));
      } else {
        bank.currentBalance = Number((bank.currentBalance + amount).toFixed(2));
        bank.availableBalance = Number((bank.availableBalance + amount).toFixed(2));
      }

      const resolvedCategory =
        parsed.data.category?.trim() ||
        autoCategorizeTransaction(parsed.data.name, parsed.data.type, parsed.data.note);

      const nowIso = new Date().toISOString();
      const tx = {
        id: generateId("tx"),
        userId: user.id,
        bankAccountId: bank.id,
        name: parsed.data.name.trim(),
        amount,
        type: parsed.data.type,
        status: fraudCheck.suspicious ? ("Flagged" as const) : ("Success" as const),
        category: resolvedCategory,
        date: nowIso,
        paymentChannel: parsed.data.paymentChannel ?? "online",
        note: parsed.data.note?.trim(),
        isFraudFlagged: fraudCheck.suspicious,
      };

      draft.transactions.unshift(tx);

      if (fraudCheck.suspicious) {
        draft.notifications.unshift({
          id: generateId("notif"),
          userId: user.id,
          title: "Unusual Transaction Flagged",
          message: `${tx.name} for ${formatCurrency(amount, currency)}: ${fraudCheck.reason}`,
          type: "security",
          read: false,
          createdAt: nowIso,
        });
      } else if (amount >= 250) {
        draft.notifications.unshift({
          id: generateId("notif"),
          userId: user.id,
          title: parsed.data.type === "credit" ? "Deposit Received" : "Large Transaction Alert",
          message: `${tx.name} (${formatCurrency(amount, currency)}) posted to ${bank.accountName}.`,
          type: "transaction",
          read: false,
          createdAt: nowIso,
        });
      }

      if (parsed.data.type === "debit") {
        evaluateBudgetAndBalanceAlerts(draft, user.id, resolvedCategory, bank.id, currency);
      }

      return { transaction: tx };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to record transaction." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = patchTxSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    const updated = updateDb((draft) => {
      const tx = draft.transactions.find(
        (t) => t.id === parsed.data.id && t.userId === user.id
      );
      if (!tx) return null;
      tx.category = parsed.data.category;
      if (parsed.data.note !== undefined) {
        tx.note = parsed.data.note;
      }
      return tx;
    });

    if (!updated) {
      return NextResponse.json({ error: "Transaction not found." }, { status: 404 });
    }
    return NextResponse.json({ transaction: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update transaction." }, { status: 500 });
  }
}
