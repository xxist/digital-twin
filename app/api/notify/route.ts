import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { checkRateLimit } from "@/lib/rate-limit";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || "";

function getClientIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  // Rate limit: 3 per minute per IP (prevent spam)
  const ip = getClientIP(req);
  const { allowed } = checkRateLimit(`notify:${ip}`, 3);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429 }
    );
  }

  if (!resend || !NOTIFY_EMAIL) {
    // Silently succeed if not configured — don't break the UX
    return NextResponse.json({ ok: true });
  }

  let body: {
    visitorName?: string;
    visitorEmail?: string;
    company?: string;
    role?: string;
    messagePreview?: string;
    sessionId?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const { visitorName, visitorEmail, company, role, messagePreview, sessionId } = body;

  if (!visitorName && !visitorEmail && !company && !messagePreview) {
    return NextResponse.json({ error: "No visitor info provided." }, { status: 400 });
  }

  try {
    await resend.emails.send({
      from: "AI Twin <notifications@yourdomain.com>",
      to: NOTIFY_EMAIL,
      subject: `Portfolio Visitor: ${visitorName || "Someone"}${company ? ` from ${company}` : ""} is chatting`,
      html: `
        <div style="font-family: Inter, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
          <h2 style="margin: 0 0 16px; font-size: 20px; letter-spacing: -0.5px;">New Portfolio Conversation</h2>

          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            ${visitorName ? `<tr><td style="padding: 8px 0; color: #525252; font-size: 13px;">Name</td><td style="padding: 8px 0; font-size: 14px; font-weight: 500;">${escapeHtml(visitorName)}</td></tr>` : ""}
            ${visitorEmail ? `<tr><td style="padding: 8px 0; color: #525252; font-size: 13px;">Email</td><td style="padding: 8px 0; font-size: 14px;"><a href="mailto:${escapeHtml(visitorEmail)}" style="color: #0E0D0A;">${escapeHtml(visitorEmail)}</a></td></tr>` : ""}
            ${company ? `<tr><td style="padding: 8px 0; color: #525252; font-size: 13px;">Company</td><td style="padding: 8px 0; font-size: 14px; font-weight: 500;">${escapeHtml(company)}</td></tr>` : ""}
            ${role ? `<tr><td style="padding: 8px 0; color: #525252; font-size: 13px;">Hiring for</td><td style="padding: 8px 0; font-size: 14px;">${escapeHtml(role)}</td></tr>` : ""}
          </table>

          ${messagePreview ? `
            <div style="background: #f5f5f0; border-radius: 12px; padding: 16px; margin-bottom: 20px;">
              <p style="margin: 0 0 4px; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: #525252;">Conversation Preview</p>
              <p style="margin: 0; font-size: 14px; line-height: 1.5;">${escapeHtml(messagePreview).slice(0, 500)}</p>
            </div>
          ` : ""}

          ${sessionId ? `<p style="font-size: 11px; color: #B0B0B0;">Session: ${escapeHtml(sessionId)}</p>` : ""}

          <hr style="border: none; border-top: 1px solid #E0E0E0; margin: 20px 0;" />
          <p style="font-size: 12px; color: #525252;">Sent from your AI Digital Twin</p>
        </div>
      `,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Notification email error:", err);
    return NextResponse.json({ ok: true }); // Don't expose errors to client
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
