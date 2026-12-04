import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserRecord } from "@/lib/auth";
import { generateId, toPublicUser, updateDb } from "@/lib/db";

const settingsSchema = z.object({
  themePreference: z.enum(["light", "dark"]).optional(),
  currencyPreference: z.enum(["INR", "USD", "GBP"]).optional(),
  mfaEnabled: z.boolean().optional(),
  dashboardWidgets: z
    .array(
      z.enum([
        "balance-overview",
        "recent-transactions",
        "spending-chart",
        "budgets-summary",
        "savings-goals",
        "financial-insights",
      ])
    )
    .optional(),
  addCustomCategory: z.string().min(2).max(40).optional(),
  removeCustomCategory: z.string().optional(),
});

export async function PATCH(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings update." }, { status: 400 });
    }

    const updated = updateDb((draft) => {
      const target = draft.users.find((u) => u.id === user.id);
      if (!target) return null;

      if (parsed.data.themePreference) {
        target.themePreference = parsed.data.themePreference;
      }
      if (parsed.data.currencyPreference) {
        target.currencyPreference = parsed.data.currencyPreference;
      }
      if (typeof parsed.data.mfaEnabled === "boolean") {
        target.mfaEnabled = parsed.data.mfaEnabled;
        draft.notifications.unshift({
          id: generateId("notif"),
          userId: user.id,
          title: parsed.data.mfaEnabled
            ? "Two-Factor Authentication Enabled"
            : "Two-Factor Authentication Disabled",
          message: parsed.data.mfaEnabled
            ? "Your account now requires a 6-digit MFA code at sign-in."
            : "Two-factor authentication was turned off in security settings.",
          type: "security",
          read: false,
          createdAt: new Date().toISOString(),
        });
      }
      if (parsed.data.dashboardWidgets) {
        target.dashboardWidgets = parsed.data.dashboardWidgets;
      }
      if (parsed.data.addCustomCategory) {
        const cat = parsed.data.addCustomCategory.trim();
        if (!target.customCategories.includes(cat)) {
          target.customCategories.push(cat);
        }
      }
      if (parsed.data.removeCustomCategory) {
        target.customCategories = target.customCategories.filter(
          (c) => c !== parsed.data.removeCustomCategory
        );
      }

      return toPublicUser(target);
    });

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}
