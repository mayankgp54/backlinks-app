import "server-only";

import { getAppUrl } from "@/lib/supabase/env";

export async function sendAppEmail(input: {
  to: string;
  subject: string;
  body: string;
  href?: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return { sent: false as const, reason: "Email delivery is not configured." };
  }

  const actionUrl = input.href
    ? `${getAppUrl().replace(/\/$/, "")}${input.href}`
    : getAppUrl();

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      text: `${input.body}\n\nOpen LinkBridge: ${actionUrl}`,
      html: `<p>${escapeHtml(input.body)}</p><p><a href="${escapeHtml(actionUrl)}">Open LinkBridge</a></p>`,
    }),
  });

  if (!response.ok) {
    return { sent: false as const, reason: "The email could not be sent." };
  }

  return { sent: true as const };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
