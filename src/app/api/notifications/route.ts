import { NextResponse } from "next/server";
import { getAuthenticatedUserRecord } from "@/lib/auth";
import { updateDb } from "@/lib/db";

export async function PATCH(req: Request) {
  const user = getAuthenticatedUserRecord();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = (await req.json()) as { id?: string; markAll?: boolean };
    updateDb((draft) => {
      for (const notif of draft.notifications) {
        if (notif.userId !== user.id) continue;
        if (body.markAll || notif.id === body.id) {
          notif.read = true;
        }
      }
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update notifications." }, { status: 500 });
  }
}
