import { NextResponse } from "next/server";
import { z } from "zod";
import { createSessionCookieValue, SESSION_COOKIE_NAME } from "@/lib/auth";
import { generateId, readDb, toPublicUser, updateDb } from "@/lib/db";
import { generateOtpCode, verifyPassword } from "@/lib/security";

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const db = readDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);

    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.mfaEnabled) {
      const code = generateOtpCode();
      const challengeId = generateId("mfa");
      updateDb((draft) => {
        draft.mfaChallenges = draft.mfaChallenges.filter(
          (c) => c.userId !== user.id || c.purpose !== "login"
        );
        draft.mfaChallenges.push({
          id: challengeId,
          userId: user.id,
          code,
          purpose: "login",
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        });
      });

      return NextResponse.json({
        mfaRequired: true,
        challengeId,
        demoCode: code,
        message: "Multi-factor authentication code generated.",
      });
    }

    const res = NextResponse.json({ user: toPublicUser(user) });
    res.cookies.set(SESSION_COOKIE_NAME, createSessionCookieValue(user.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
