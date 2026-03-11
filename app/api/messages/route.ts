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

export async function POST(req: NextRequest) {
  const ip = getClientIP(req);
  const { allowed } = checkRateLimit(
    `messages:${ip}`,
    CONFIG.RATE_LIMIT_MESSAGES
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429 }
    );
  }

  const supabase = createServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: true });
  }

  let body: {
    sessionId?: string;
    role?: string;
    content?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.sessionId || !body.role || !body.content) {
    return NextResponse.json(
      { error: "sessionId, role, and content are required." },
      { status: 400 }
    );
  }

  if (body.role !== "user" && body.role !== "assistant") {
    return NextResponse.json(
      { error: "role must be 'user' or 'assistant'." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("messages").insert({
    session_id: body.sessionId,
    role: body.role,
    content: body.content,
  });

  if (error) {
    console.error("Message persist error:", error);
    return NextResponse.json(
      { error: "Failed to persist message." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
