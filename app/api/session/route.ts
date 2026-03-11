import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase";
import { checkRateLimit } from "@/lib/rate-limit";
import { CONFIG } from "@/lib/constants";

function getClientIP(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function detectDeviceType(ua: string): string {
  const lower = ua.toLowerCase();
  if (/tablet|ipad|playbook|silk/.test(lower)) return "tablet";
  if (/mobile|iphone|ipod|android.*mobile|windows phone/.test(lower))
    return "mobile";
  return "desktop";
}

export async function POST(req: NextRequest) {
  const ip = getClientIP(req);
  const { allowed } = checkRateLimit(
    `session:${ip}`,
    CONFIG.RATE_LIMIT_SESSION
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429 }
    );
  }

  const supabase = createServerClient();
  if (!supabase) {
    return NextResponse.json({ sessionId: null });
  }

  let body: {
    visitorId?: string;
    referrer?: string;
    userAgent?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const userAgent = body.userAgent || "";
  const deviceType = detectDeviceType(userAgent);

  const { data, error } = await supabase
    .from("sessions")
    .insert({
      visitor_id: body.visitorId || null,
      referrer: body.referrer || null,
      user_agent: userAgent || null,
      device_type: deviceType,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Session creation error:", error);
    return NextResponse.json(
      { error: "Failed to create session." },
      { status: 500 }
    );
  }

  return NextResponse.json({ sessionId: data.id });
}

export async function PATCH(req: NextRequest) {
  const ip = getClientIP(req);
  const { allowed } = checkRateLimit(
    `session:${ip}`,
    CONFIG.RATE_LIMIT_SESSION
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429 }
    );
  }

  const supabase = createServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: true });
  }

  let body: {
    sessionId?: string;
    messageCount?: number;
    jdAnalyzed?: boolean;
    ended?: boolean;
    visitorName?: string;
    visitorEmail?: string;
    company?: string;
    role?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.sessionId) {
    return NextResponse.json(
      { error: "sessionId is required." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.messageCount === "number")
    updates.message_count = body.messageCount;
  if (body.jdAnalyzed) updates.jd_analyzed = true;
  if (body.ended) updates.ended_at = new Date().toISOString();
  if (body.visitorName) updates.visitor_name = body.visitorName;
  if (body.visitorEmail) updates.visitor_email = body.visitorEmail;
  if (body.company) updates.company = body.company;
  if (body.role) updates.hiring_role = body.role;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const { error } = await supabase
    .from("sessions")
    .update(updates)
    .eq("id", body.sessionId);

  if (error) {
    console.error("Session update error:", error);
    return NextResponse.json(
      { error: "Failed to update session." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
