import "server-only";
import nodemailer from "nodemailer";

function transport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;

  const port = Number(SMTP_PORT || 465);
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

export async function sendResetEmail(to: string, name: string, link: string) {
  const mailer = transport();

  if (!mailer) {
    if (process.env.NODE_ENV !== "production") {
      // no SMTP set up locally - print the link so the flow can still be tested
      console.log(`\n[dev] password reset for ${to}:\n${link}\n`);
      return;
    }
    throw new Error("SMTP is not configured");
  }

  const firstName = name.split(" ")[0];

  await mailer.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject: "Reset your Crystal People password",
    text: [
      `Hi ${firstName},`,
      "",
      "Someone (hopefully you) asked to reset your Crystal People password.",
      "Use this link within the next 30 minutes:",
      "",
      link,
      "",
      "If you didn't ask for this, you can ignore this email - your password won't change.",
    ].join("\n"),
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1f2937">
        <div style="background:#0b1f3a;color:#fff;padding:18px 24px;border-radius:10px 10px 0 0;font-size:18px;font-weight:bold">
          Crystal People
        </div>
        <div style="border:1px solid #e5e7eb;border-top:0;padding:24px;border-radius:0 0 10px 10px">
          <p>Hi ${escapeHtml(firstName)},</p>
          <p>Someone (hopefully you) asked to reset your Crystal People password. The link below works for 30 minutes.</p>
          <p style="text-align:center;margin:28px 0">
            <a href="${link}" style="background:#0b1f3a;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold">
              Choose a new password
            </a>
          </p>
          <p style="font-size:13px;color:#6b7280">If you didn't ask for this, just ignore this email. Your password stays the same.</p>
        </div>
      </div>`,
  });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
