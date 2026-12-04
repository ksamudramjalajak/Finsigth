import { NextResponse } from "next/server";
import { z } from "zod";
import { generateId, readDb, updateDb } from "@/lib/db";
import { isSmtpConfigured, sendRecoveryEmail } from "@/lib/mailer";
import { generateOtpCode, hashPassword } from "@/lib/security";

const requestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("request"),
    email: z.string().trim().email("Please enter a valid email address."),
  }),
  z.object({
    action: z.literal("reset"),
    email: z.string().trim().email("Please enter a valid email address."),
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Verification code must be 6 digits."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters."),
  }),
]);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();

    if (parsed.data.action === "request") {
      // Read first so unknown emails do not trigger a disk write
      const db = readDb();
      const existingUser = db.users.find(
        (u) => u.email.toLowerCase() === email
      );
      if (!existingUser) {
        return NextResponse.json(
          { error: "No account found with that email.", notFound: true },
          { status: 404 }
        );
      }

      const code = generateOtpCode();
      const smtpEnabled = isSmtpConfigured();

      if (smtpEnabled) {
        try {
          await sendRecoveryEmail({
            to: existingUser.email,
            code,
            firstName: existingUser.firstName,
          });
        } catch (err) {
          console.error("SMTP recovery email failed:", err);
          return NextResponse.json(
            {
              error:
                "Failed to send recovery email via SMTP. Verify SMTP_USER, SMTP_PASS, and SMTP_HOST in .env.local.",
            },
            { status: 502 }
          );
        }
      }

      updateDb((draft) => {
        draft.mfaChallenges = draft.mfaChallenges.filter(
          (c) => c.userId !== existingUser.id || c.purpose !== "recovery"
        );
        draft.mfaChallenges.push({
          id: generateId("rec"),
          userId: existingUser.id,
          code,
          purpose: "recovery",
          expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        });
      });

      if (smtpEnabled) {
        return NextResponse.json({
          message: `A 6-digit recovery code has been sent to ${existingUser.email}.`,
          emailSent: true,
        });
      }

      return NextResponse.json({
        message: "SMTP is not configured yet — showing local recovery code.",
        emailSent: false,
        demoCode: code,
      });
    }

    const { code, newPassword } = parsed.data;
    const db = readDb();
    const targetUser = db.users.find((u) => u.email.toLowerCase() === email);
    if (!targetUser) {
      return NextResponse.json(
        { error: "Account not found.", notFound: true },
        { status: 404 }
      );
    }

    const challenge = db.mfaChallenges.find(
      (c) => c.userId === targetUser.id && c.purpose === "recovery"
    );
    if (!challenge) {
      return NextResponse.json(
        { error: "Please request a recovery code first." },
        { status: 400 }
      );
    }

    if (new Date(challenge.expiresAt).getTime() < Date.now()) {
      updateDb((draft) => {
        draft.mfaChallenges = draft.mfaChallenges.filter(
          (c) => c.id !== challenge.id
        );
      });
      return NextResponse.json(
        { error: "Recovery code expired. Please request a new code." },
        { status: 400 }
      );
    }

    if (challenge.code !== code) {
      return NextResponse.json(
        { error: "Invalid recovery verification code." },
        { status: 400 }
      );
    }

    updateDb((draft) => {
      const user = draft.users.find((u) => u.id === targetUser.id);
      if (!user) return;
      user.passwordHash = hashPassword(newPassword);
      draft.mfaChallenges = draft.mfaChallenges.filter(
        (c) => !(c.userId === user.id && c.purpose === "recovery")
      );
      draft.notifications.unshift({
        id: generateId("notif"),
        userId: user.id,
        title: "Password Reset Completed",
        message:
          "Your account password was successfully updated via account recovery.",
        type: "security",
        read: false,
        createdAt: new Date().toISOString(),
      });
    });

    return NextResponse.json({
      message: "Password updated. You can now sign in.",
    });
  } catch {
    return NextResponse.json(
      { error: "Account recovery failed." },
      { status: 500 }
    );
  }
}
