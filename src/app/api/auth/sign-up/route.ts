import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionCookieValue, SESSION_COOKIE_NAME } from "@/lib/auth";
import { generateId, toPublicUser, updateDb } from "@/lib/db";
import { encryptSensitive, hashPassword } from "@/lib/security";

const signUpSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(1),
  address1: z.string().min(3),
  city: z.string().min(2),
  state: z.string().min(2).max(20),
  postalCode: z.string().min(3),
  dateOfBirth: z.string().min(4),
  ssn: z.string().min(4),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration fields." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();

    const outcome = updateDb((draft) => {
      if (draft.users.some((u) => u.email.toLowerCase() === email)) {
        return { error: "An account with this email already exists." };
      }

      const userId = generateId("usr");
      const nowIso = new Date().toISOString();

      const newUser = {
        id: userId,
        email,
        passwordHash: hashPassword(parsed.data.password),
        firstName: parsed.data.firstName.trim(),
        lastName: parsed.data.lastName.trim(),
        address1: parsed.data.address1.trim(),
        city: parsed.data.city.trim(),
        state: parsed.data.state.trim().toUpperCase(),
        postalCode: parsed.data.postalCode.trim(),
        dateOfBirth: parsed.data.dateOfBirth,
        ssnEncrypted: encryptSensitive(parsed.data.ssn.trim()),
        mfaEnabled: false,
        themePreference: "light" as const,
        currencyPreference: "INR" as const,
        dashboardWidgets: [
          "balance-overview" as const,
          "recent-transactions" as const,
          "spending-chart" as const,
          "budgets-summary" as const,
          "savings-goals" as const,
          "financial-insights" as const,
        ],
        customCategories: [],
        createdAt: nowIso,
      };

      const mask = String(Math.floor(1000 + Math.random() * 9000));
      const checkingId = generateId("bank");

      draft.users.push(newUser);
      draft.bankAccounts.push({
        id: checkingId,
        userId,
        institutionId: "ins_chase",
        institutionName: "Plaid Bank",
        accountName: "Plaid Checking",
        officialName: "FinSight Primary Checking",
        type: "checking",
        mask,
        sharableId: `fs_plaid_${mask}`,
        currentBalance: 1000.0,
        availableBalance: 1000.0,
        cardTheme: "purple",
        expiry: "09/28",
        createdAt: nowIso,
      });

      draft.transactions.push({
        id: generateId("tx"),
        userId,
        bankAccountId: checkingId,
        name: "Welcome Opening Deposit",
        amount: 1000.0,
        type: "credit",
        status: "Success",
        category: "Income",
        date: nowIso,
        paymentChannel: "ach",
        note: "Initial account funding",
      });

      draft.budgets.push(
        {
          id: generateId("bgt"),
          userId,
          category: "Food and Dining",
          limitAmount: 300,
          period: "monthly",
          color: "pink",
          createdAt: nowIso,
        },
        {
          id: generateId("bgt"),
          userId,
          category: "Subscriptions",
          limitAmount: 75,
          period: "monthly",
          color: "blue",
          createdAt: nowIso,
        }
      );

      draft.notifications.push({
        id: generateId("notif"),
        userId,
        title: "Welcome to FinSight",
        message: "Your encrypted account and starter Plaid Checking account (₹1,000.00) are ready.",
        type: "security",
        read: false,
        createdAt: nowIso,
      });

      return { user: newUser };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: 409 });
    }

    const res = NextResponse.json({ user: toPublicUser(outcome.user) }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, createSessionCookieValue(outcome.user.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
