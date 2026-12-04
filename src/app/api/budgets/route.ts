import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserRecord } from "@/lib/auth";
import { generateId, readDb, updateDb } from "@/lib/db";

const budgetSchema = z.object({
  category: z.string().min(2).max(50),
  limitAmount: z.number().positive().max(1000000),
  period: z.enum(["monthly", "custom"]).default("monthly"),
  color: z.enum(["blue", "pink", "green", "purple", "amber"]).default("purple"),
});

export async function GET() {
  const user = getAuthenticatedUserRecord();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = readDb();
  return NextResponse.json({
    budgets: db.budgets.filter((b) => b.userId === user.id),
  });
}

export async function POST(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = budgetSchema.safeParse({
      ...body,
      limitAmount: Number(body.limitAmount),
    });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid budget data." },
        { status: 400 }
      );
    }

    const budget = updateDb((draft) => {
      const existing = draft.budgets.find(
        (b) =>
          b.userId === user.id &&
          b.category.toLowerCase() === parsed.data.category.trim().toLowerCase()
      );
      if (existing) {
        existing.limitAmount = Number(parsed.data.limitAmount.toFixed(2));
        existing.period = parsed.data.period;
        existing.color = parsed.data.color;
        return existing;
      }

      const created = {
        id: generateId("bgt"),
        userId: user.id,
        category: parsed.data.category.trim(),
        limitAmount: Number(parsed.data.limitAmount.toFixed(2)),
        period: parsed.data.period,
        color: parsed.data.color,
        createdAt: new Date().toISOString(),
      };
      draft.budgets.push(created);
      return created;
    });

    return NextResponse.json({ budget }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save budget." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing budget id" }, { status: 400 });

  updateDb((draft) => {
    draft.budgets = draft.budgets.filter(
      (b) => !(b.id === id && b.userId === user.id)
    );
  });
  return NextResponse.json({ ok: true });
}
