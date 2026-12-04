import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionCookieValue, SESSION_COOKIE_NAME } from "@/lib/auth";
import { toPublicUser, updateDb } from "@/lib/db";

const mfaSchema = z.object({
  challengeId: z.string().min(1),
  code: z.string().length(6),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = mfaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter the 6-digit verification code." },
        { status: 400 }
      );
    }

    const result = updateDb((draft) => {
      const idx = draft.mfaChallenges.findIndex(
        (c) => c.id === parsed.data.challengeId && c.purpose === "login"
      );
      if (idx === -1) return { error: "Verification challenge expired or invalid." };
      const challenge = draft.mfaChallenges[idx];
      if (new Date(challenge.expiresAt).getTime() < Date.now()) {
        draft.mfaChallenges.splice(idx, 1);
        return { error: "Verification code has expired. Please sign in again." };
      }
      if (challenge.code !== parsed.data.code.trim()) {
        return { error: "Incorrect 6-digit verification code." };
      }
      draft.mfaChallenges.splice(idx, 1);
      const user = draft.users.find((u) => u.id === challenge.userId);
      if (!user) return { error: "User not found." };
      return { user };
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    const res = NextResponse.json({ user: toPublicUser(result.user) });
    res.cookies.set(SESSION_COOKIE_NAME, createSessionCookieValue(result.user.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Verification failed." }, { status: 500 });
  }
}
