import { NextResponse } from "next/server";
import { createSessionCookieValue, SESSION_COOKIE_NAME } from "@/lib/auth";
import { generateId, readDb, toPublicUser, updateDb } from "@/lib/db";
import { generateOtpCode } from "@/lib/security";

export async function POST() {
  try {
    const db = readDb();
    const demoUser =
      db.users.find((u) => u.email.toLowerCase() === "jaraso@gmail.com") ??
      db.users[0];

    if (!demoUser) {
      return NextResponse.json(
        { error: "Demo user is not available." },
        { status: 404 }
      );
    }

    if (demoUser.mfaEnabled) {
      const code = generateOtpCode();
      const challengeId = generateId("mfa");
      updateDb((draft) => {
        draft.mfaChallenges = draft.mfaChallenges.filter(
          (c) => c.userId !== demoUser.id || c.purpose !== "login"
        );
        draft.mfaChallenges.push({
          id: challengeId,
          userId: demoUser.id,
          code,
          purpose: "login",
          expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        });
      });

      return NextResponse.json({
        mfaRequired: true,
        challengeId,
        demoCode: code,
        email: demoUser.email,
      });
    }

    const res = NextResponse.json({ user: toPublicUser(demoUser) });
    res.cookies.set(SESSION_COOKIE_NAME, createSessionCookieValue(demoUser.id), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in with demo account." },
      { status: 500 }
    );
  }
}
