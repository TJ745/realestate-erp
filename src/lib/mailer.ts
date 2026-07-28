import "server-only";

import nodemailer from "nodemailer";

import { env } from "@/lib/env";

const transporter = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth:
        env.SMTP_USER && env.SMTP_PASSWORD
          ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
          : undefined,
    })
  : null;

type MailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

/**
 * Sends an email. Returns false (and logs) when SMTP isn't configured or
 * delivery fails — callers treat email as best-effort, never as a blocker.
 */
export async function sendMail(input: MailInput): Promise<boolean> {
  if (!transporter) {
    console.warn(`[mailer] SMTP not configured — skipped "${input.subject}" to ${input.to}`);
    return false;
  }
  try {
    await transporter.sendMail({ from: env.SMTP_FROM, ...input });
    return true;
  } catch (error) {
    console.error("[mailer] send failed", { to: input.to, subject: input.subject, error });
    return false;
  }
}

export async function sendPasswordResetEmail(input: {
  to: string;
  resetUrl: string;
}): Promise<boolean> {
  const subject = "Reset your password";
  const text = [
    `We received a request to reset your Estate ERP password.`,
    ``,
    `Reset your password: ${input.resetUrl}`,
    ``,
    `This link expires in 1 hour. If you didn't request this, you can ignore this email.`,
  ].join("\n");
  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto">
      <h2 style="margin-bottom:8px">Reset your password</h2>
      <p style="color:#555">We received a request to reset your Estate ERP password.</p>
      <p style="margin:24px 0">
        <a href="${input.resetUrl}"
           style="background:#111;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none">
          Reset password
        </a>
      </p>
      <p style="color:#888;font-size:13px">This link expires in 1 hour.
        If you didn't request this, you can ignore this email.</p>
    </div>`;
  return sendMail({ to: input.to, subject, html, text });
}

export async function sendAccessApprovedEmail(input: {
  to: string;
  name: string;
  signUpUrl: string;
}): Promise<boolean> {
  const subject = "You're approved — set up your Estate ERP account";
  const text = [
    `Hi ${input.name},`,
    ``,
    `Your request for access to Estate ERP has been approved. Create your account to get started:`,
    ``,
    `${input.signUpUrl}`,
    ``,
    `Use this email address (${input.to}) when you sign up.`,
  ].join("\n");
  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto">
      <h2 style="margin-bottom:8px">You're approved</h2>
      <p style="color:#555">Hi ${input.name}, your request for access to Estate ERP has been approved.</p>
      <p style="margin:24px 0">
        <a href="${input.signUpUrl}"
           style="background:#111;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none">
          Create your account
        </a>
      </p>
      <p style="color:#888;font-size:13px">Use this email address (${input.to}) when you sign up.</p>
    </div>`;
  return sendMail({ to: input.to, subject, html, text });
}

export async function sendInvitationEmail(input: {
  to: string;
  companyName: string;
  inviterName: string;
  roleName: string;
  acceptUrl: string;
}): Promise<boolean> {
  const subject = `${input.inviterName} invited you to join ${input.companyName}`;
  const text = [
    `${input.inviterName} invited you to join ${input.companyName} as ${input.roleName}.`,
    ``,
    `Accept the invitation: ${input.acceptUrl}`,
    ``,
    `This invitation expires in 7 days.`,
  ].join("\n");
  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto">
      <h2 style="margin-bottom:8px">Join ${input.companyName}</h2>
      <p style="color:#555">${input.inviterName} invited you to join
        <strong>${input.companyName}</strong> as <strong>${input.roleName}</strong>.</p>
      <p style="margin:24px 0">
        <a href="${input.acceptUrl}"
           style="background:#111;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none">
          Accept invitation
        </a>
      </p>
      <p style="color:#888;font-size:13px">This invitation expires in 7 days.
        If you weren't expecting it, you can ignore this email.</p>
    </div>`;
  return sendMail({ to: input.to, subject, html, text });
}
