import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import type { Site } from "./sites";

let transporter: Transporter | null | undefined;

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter;
  const host = process.env.SMTP_HOST;
  if (!host) {
    if (process.env.NODE_ENV === "production") {
      console.warn("[mail] SMTP_HOST is not set; emails will only be logged.");
    }
    transporter = null;
    return null;
  }
  const port = Number(process.env.SMTP_PORT ?? 587);
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" }
      : undefined,
  });
  return transporter;
}

export type Mail = {
  site: Site;
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export async function sendMail({ site, to, subject, text, html }: Mail) {
  const from = site.mailFrom ?? `${site.name} <no-reply@${site.host.split(":")[0]}>`;
  const t = getTransporter();
  if (!t) {
    console.info(`[mail] (not sent, no SMTP) from=${from} to=${to}\nSubject: ${subject}\n\n${text}\n`);
    return;
  }
  await t.sendMail({ from, to, subject, text, html });
}

/** Minimal, client-safe HTML email: one paragraph block plus a button. */
export function simpleHtml(opts: { heading: string; body: string; cta: string; url: string; footer: string }) {
  const esc = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f6f4;font-family:system-ui,sans-serif;color:#1a1a1a">
<div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:28px">
<h1 style="font-size:20px;margin:0 0 12px">${esc(opts.heading)}</h1>
<p style="line-height:1.5;margin:0 0 20px">${esc(opts.body)}</p>
<a href="${esc(opts.url)}" style="display:inline-block;background:#1a1a1a;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px">${esc(opts.cta)}</a>
<p style="font-size:12px;color:#777;margin:24px 0 0;line-height:1.4">${esc(opts.footer)}</p>
</div></body></html>`;
}
