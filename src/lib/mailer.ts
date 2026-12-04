import nodemailer from "nodemailer";
import type SMTPTransport from "nodemailer/lib/smtp-transport";

const PLACEHOLDER_VALUES = new Set([
  "",
  "your-email@gmail.com",
  "your-16-char-app-password",
]);

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number(process.env.SMTP_PORT || "587");
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE.toLowerCase() === "true"
      : port === 465;
  const user = (process.env.SMTP_USER || "").trim();
  const rawPass = (process.env.SMTP_PASS || "").trim();
  const pass = host.toLowerCase().includes("gmail")
    ? rawPass.replace(/\s+/g, "")
    : rawPass;
  const rawFrom = (process.env.SMTP_FROM || "").trim();
  const from = rawFrom.includes("@")
    ? rawFrom
    : `FinSight Security <${user}>`;

  return { host, port, secure, user, pass, from };
}

export function isSmtpConfigured(): boolean {
  const { user, pass } = getSmtpConfig();
  return !PLACEHOLDER_VALUES.has(user) && !PLACEHOLDER_VALUES.has(pass);
}

function buildTransport(
  host: string,
  port: number,
  secure: boolean,
  user: string,
  pass: string
) {
  const options: SMTPTransport.Options & { family?: number } = {
    host,
    port,
    secure,
    auth: { user, pass },
    family: 4,
    connectionTimeout: 6000,
    greetingTimeout: 6000,
  };
  return nodemailer.createTransport(options);
}

export async function sendRecoveryEmail(params: {
  to: string;
  code: string;
  firstName: string;
}): Promise<void> {
  const { host, port, secure, user, pass, from } = getSmtpConfig();

  const subject = "FinSight — Password Recovery Verification Code";
  const text = [
    `Hi ${params.firstName},`,
    "",
    `Your FinSight password recovery code is: ${params.code}`,
    "",
    "This code expires in 15 minutes. If you did not request a password reset, you can safely ignore this email.",
    "",
    "— FinSight Security",
  ].join("\n");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;background:#ffffff;color:#111827;">
      <h2 style="margin:0 0 8px;font-size:20px;color:#6d28d9;">FinSight Security</h2>
      <p style="margin:0 0 16px;font-size:14px;color:#4b5563;">Hi ${params.firstName}, use the verification code below to reset your password:</p>
      <div style="margin:20px 0;padding:16px;border-radius:12px;background:#f5f3ff;border:1px solid #ddd6fe;text-align:center;">
        <span style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#5b21b6;">${params.code}</span>
      </div>
      <p style="margin:0;font-size:12px;color:#6b7280;">This code expires in 15 minutes. If you didn't request this reset, please ignore this email.</p>
    </div>
  `;

  const mailOptions = {
    from,
    to: params.to,
    subject,
    text,
    html,
  };

  try {
    const transporter = buildTransport(host, port, secure, user, pass);
    await transporter.sendMail(mailOptions);
  } catch (err) {
    const code = (err as { code?: string })?.code;
    // Automatically fall back to STARTTLS port 587 if port 465 is blocked/timed out
    if (
      port === 465 &&
      (code === "ETIMEDOUT" || code === "ESOCKET" || code === "ECONNREFUSED")
    ) {
      const fallback = buildTransport(host, 587, false, user, pass);
      await fallback.sendMail(mailOptions);
      return;
    }
    throw err;
  }
}
