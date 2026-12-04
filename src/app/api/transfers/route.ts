import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserRecord } from "@/lib/auth";
import { evaluateBudgetAndBalanceAlerts } from "@/lib/budgetAlerts";
import { detectSuspiciousTransaction } from "@/lib/categorizer";
import { generateId, updateDb } from "@/lib/db";
import { formatCurrency } from "@/lib/utils";

const transferSchema = z.object({
  senderBankId: z.string().min(1),
  recipientEmail: z.string().email("Enter a valid recipient email"),
  sharableId: z.string().min(4, "Enter receiver's Plaid sharable ID"),
  amount: z.number().positive("Amount must be greater than zero").max(500000),
  note: z.string().max(240).optional(),
});

export async function POST(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = transferSchema.safeParse({
      ...body,
      amount: Number(body.amount),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid transfer details." },
        { status: 400 }
      );
    }

    const result = updateDb((draft) => {
      const senderBank = draft.bankAccounts.find(
        (b) => b.id === parsed.data.senderBankId && b.userId === user.id
      );
      if (!senderBank) {
        return { error: "Source bank account not found." };
      }

      if (senderBank.sharableId === parsed.data.sharableId.trim()) {
        return { error: "Cannot transfer to the same bank account." };
      }

      const currency = user.currencyPreference ?? "INR";
      const amount = Number(parsed.data.amount.toFixed(2));
      if (senderBank.availableBalance < amount) {
        return {
          error: `Insufficient funds in ${senderBank.accountName} (Available: ${formatCurrency(senderBank.availableBalance, currency)}).`,
        };
      }

      const userTxs = draft.transactions.filter((t) => t.userId === user.id);
      const fraudCheck = detectSuspiciousTransaction(
        amount,
        userTxs,
        senderBank.availableBalance,
        currency
      );

      senderBank.currentBalance = Number((senderBank.currentBalance - amount).toFixed(2));
      senderBank.availableBalance = Number((senderBank.availableBalance - amount).toFixed(2));

      const nowIso = new Date().toISOString();
      const recipientBank = draft.bankAccounts.find(
        (b) => b.sharableId === parsed.data.sharableId.trim()
      );

      const senderTx = {
        id: generateId("tx"),
        userId: user.id,
        bankAccountId: senderBank.id,
        name: `Transfer to ${parsed.data.recipientEmail.trim()}`,
        amount,
        type: "debit" as const,
        status: fraudCheck.suspicious ? ("Flagged" as const) : ("Success" as const),
        category: "Transfer",
        date: nowIso,
        paymentChannel: "transfer" as const,
        note: parsed.data.note?.trim() || "Quick Payment Transfer",
        recipientEmail: parsed.data.recipientEmail.trim(),
        recipientSharableId: parsed.data.sharableId.trim(),
        isFraudFlagged: fraudCheck.suspicious,
      };
      draft.transactions.unshift(senderTx);

      if (recipientBank) {
        recipientBank.currentBalance = Number(
          (recipientBank.currentBalance + amount).toFixed(2)
        );
        recipientBank.availableBalance = Number(
          (recipientBank.availableBalance + amount).toFixed(2)
        );
        draft.transactions.unshift({
          id: generateId("tx"),
          userId: recipientBank.userId,
          bankAccountId: recipientBank.id,
          name: `Transfer from ${user.firstName} ${user.lastName}`,
          amount,
          type: "credit",
          status: "Success",
          category: "Transfer",
          date: nowIso,
          paymentChannel: "transfer",
          note: parsed.data.note?.trim() || "Incoming payment transfer",
        });

        const recipientUser = draft.users.find((u) => u.id === recipientBank.userId);
        const recipientCurrency = recipientUser?.currencyPreference ?? "INR";
        draft.notifications.unshift({
          id: generateId("notif"),
          userId: recipientBank.userId,
          title: "Funds Received",
          message: `You received ${formatCurrency(amount, recipientCurrency)} from ${user.email} into ${recipientBank.accountName}.`,
          type: "transaction",
          read: false,
          createdAt: nowIso,
        });
      }

      draft.notifications.unshift({
        id: generateId("notif"),
        userId: user.id,
        title: fraudCheck.suspicious ? "Large Transfer Alert" : "Transfer Completed",
        message: `Sent ${formatCurrency(amount, currency)} from ${senderBank.accountName} to ${parsed.data.recipientEmail.trim()}.`,
        type: fraudCheck.suspicious ? "security" : "transaction",
        read: false,
        createdAt: nowIso,
      });

      evaluateBudgetAndBalanceAlerts(draft, user.id, "Transfer", senderBank.id, currency);

      return {
        transfer: senderTx,
        internalSettled: Boolean(recipientBank),
      };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Payment transfer failed." }, { status: 500 });
  }
}
