import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserRecord } from "@/lib/auth";
import { generateId, readDb, updateDb } from "@/lib/db";
import { PLAID_INSTITUTIONS } from "@/lib/institutions";
import { formatCurrency } from "@/lib/utils";
import { CardTheme } from "@/types";

const createBankSchema = z.object({
  institutionId: z.string().min(1),
  accountName: z.string().min(2).max(50),
  type: z.enum(["checking", "savings", "credit"]),
  initialBalance: z.number().min(0).max(1000000),
});

const CARD_THEMES: CardTheme[] = ["purple", "blue", "emerald", "slate"];

export async function GET() {
  const user = getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const db = readDb();
  const banks = db.bankAccounts.filter((b) => b.userId === user.id);
  return NextResponse.json({ bankAccounts: banks });
}

export async function POST(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createBankSchema.safeParse({
      ...body,
      initialBalance: Number(body.initialBalance),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid bank details." },
        { status: 400 }
      );
    }

    const institution = PLAID_INSTITUTIONS.find(
      (i) => i.id === parsed.data.institutionId
    );
    if (!institution) {
      return NextResponse.json(
        { error: "Unsupported institution selected." },
        { status: 400 }
      );
    }

    const bank = updateDb((draft) => {
      const existingCount = draft.bankAccounts.filter(
        (b) => b.userId === user.id
      ).length;
      const mask = String(Math.floor(1000 + Math.random() * 9000));
      const nowIso = new Date().toISOString();
      const bankId = generateId("bank");

      const created = {
        id: bankId,
        userId: user.id,
        institutionId: institution.id,
        institutionName: institution.name,
        accountName: parsed.data.accountName.trim(),
        officialName: `${institution.name} ${parsed.data.accountName.trim()}`,
        type: parsed.data.type,
        mask,
        sharableId: `fs_${institution.id.replace("ins_", "")}_${mask}`,
        currentBalance: Number(parsed.data.initialBalance.toFixed(2)),
        availableBalance: Number(parsed.data.initialBalance.toFixed(2)),
        cardTheme: CARD_THEMES[existingCount % CARD_THEMES.length],
        expiry: "10/29",
        createdAt: nowIso,
      };

      draft.bankAccounts.push(created);

      if (created.currentBalance > 0) {
        draft.transactions.unshift({
          id: generateId("tx"),
          userId: user.id,
          bankAccountId: bankId,
          name: `${institution.name} Linked Balance Sync`,
          amount: created.currentBalance,
          type: "credit",
          status: "Success",
          category: "Income",
          date: nowIso,
          paymentChannel: "ach",
          note: `Connected via Plaid Link (${institution.name})`,
        });
      }

      draft.notifications.unshift({
        id: generateId("notif"),
        userId: user.id,
        title: "New Bank Account Linked",
        message: `${created.accountName} (${institution.name} ••••${mask}) linked with ${formatCurrency(created.currentBalance, user.currencyPreference ?? "INR")}.`,
        type: "balance",
        read: false,
        createdAt: nowIso,
      });

      return created;
    });

    return NextResponse.json({ bankAccount: bank }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to connect bank account." }, { status: 500 });
  }
}
