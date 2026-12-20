import { NextResponse } from "next/server";

export const runtime = "nodejs";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUBJECTS = new Set([
  "General question",
  "Technical support",
  "Feedback",
  "Partnership",
  "Sponsorship application",
  "Suggestion or idea",
]);
const SUPPORT_TYPES = new Set([
  "Financial sponsorship",
  "Learning materials or equipment",
  "Scholarships or learner support",
  "Services or expertise",
  "Other partnership",
]);

function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLength)
    : "";
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !requestHost) {
    return NextResponse.json({ error: "We couldn’t verify this request. Refresh the page and try again." }, { status: 403 });
  }

  try {
    if (new URL(origin).host !== requestHost) {
      return NextResponse.json({ error: "We couldn’t verify this request. Refresh the page and try again." }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "We couldn’t verify this request. Refresh the page and try again." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 12_000) {
    return NextResponse.json({ error: "Your message is too large." }, { status: 413 });
  }

  let input: Record<string, unknown>;
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid request body");
    input = body as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Please refresh the page and try again." }, { status: 400 });
  }

  // Quietly accept honeypot submissions without sending them onward.
  if (cleanText(input.website, 200)) return NextResponse.json({ ok: true });

  const name = cleanText(input.name, 100).replace(/\s+/g, " ");
  const email = cleanText(input.email, 254).toLowerCase();
  const subject = cleanText(input.subject, 80);
  const message = cleanText(input.message, 1000);
  const organization = cleanText(input.organization, 150).replace(/\s+/g, " ");
  const supportType = cleanText(input.supportType, 100);
  const isSponsorship = subject === "Sponsorship application";
  if (
    name.length < 2 ||
    !EMAIL_PATTERN.test(email) ||
    !SUBJECTS.has(subject) ||
    message.length < 10 ||
    (isSponsorship && (organization.length < 2 || !SUPPORT_TYPES.has(supportType)))
  ) {
    return NextResponse.json({ error: "Please check your details and try again." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      error: isSponsorship
        ? "Sponsorship applications are temporarily unavailable. Please email info@ceojacklearninghub.com instead."
        : "Contact messages are temporarily unavailable. Please email info@ceojacklearninghub.com instead.",
    }, { status: 503 });
  }

  const recipient = subject === "Technical support"
    ? "support@ceojacklearninghub.com"
    : subject === "Partnership" || isSponsorship
      ? "info@ceojacklearninghub.com"
      : "hello@ceojacklearninghub.com";
  const idempotencyKey = typeof input.idempotencyKey === "string" && /^[0-9a-f-]{36}$/i.test(input.idempotencyKey)
    ? input.idempotencyKey
    : crypto.randomUUID();
  const text = [
    isSponsorship
      ? "A sponsorship application was sent through the CEO JACK LEARNING HUB website."
      : "A new message was sent through the CEO JACK LEARNING HUB contact form.",
    "",
    `Name: ${name}`,
    `Reply email: ${email}`,
    ...(isSponsorship ? [`Organization: ${organization}`, `Type of support: ${supportType}`] : [`Subject: ${subject}`]),
    "",
    "Message:",
    message,
  ].join("\n");

  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `${isSponsorship ? "sponsorship" : "contact"}-${idempotencyKey}`,
      },
      body: JSON.stringify({
        from: "CEO JACK LEARNING HUB <info@ceojacklearninghub.com>",
        to: [recipient],
        reply_to: email,
        subject: isSponsorship ? `Sponsorship application: ${organization}` : `Contact form: ${subject}`,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!resendResponse.ok) {
      console.error("Contact email provider rejected a message", { status: resendResponse.status });
      return NextResponse.json({
        error: resendResponse.status === 429
          ? "We’re receiving messages too quickly. Please wait a moment and try again."
          : "We couldn’t send your message right now. Please try again shortly.",
      }, { status: resendResponse.status === 429 ? 429 : 502 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Contact email request failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "We couldn’t send your message right now. Please try again shortly." }, { status: 502 });
  }
}
