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

export async function GET(req: NextRequest) {
  // Auth check
  const password = process.env.ANALYTICS_PASSWORD;
  if (!password) {
    return NextResponse.json(
      { error: "Analytics not configured." },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get("authorization");
  const token = authHeader?.replace("Bearer ", "");
  if (token !== password) {
    return NextResponse.json(
      { error: "Unauthorized." },
      { status: 401 }
    );
  }

  // Rate limit
  const ip = getClientIP(req);
  const { allowed } = checkRateLimit(
    `analytics:${ip}`,
    CONFIG.RATE_LIMIT_ANALYTICS
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429 }
    );
  }

  const supabase = createServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase not configured." },
      { status: 503 }
    );
  }

  try {
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).toISOString();
    const weekStart = new Date(
      now.getTime() - 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    // Fetch all sessions
    const { data: sessions, error: sessionsError } = await supabase
      .from("sessions")
      .select("id, started_at, message_count, device_type");

    if (sessionsError) throw sessionsError;

    const allSessions = sessions || [];
    const totalSessions = allSessions.length;
    const todaySessions = allSessions.filter(
      (s) => s.started_at >= todayStart
    ).length;
    const weekSessions = allSessions.filter(
      (s) => s.started_at >= weekStart
    ).length;

    // Average messages per session
    const totalMessageCount = allSessions.reduce(
      (sum, s) => sum + (s.message_count || 0),
      0
    );
    const avgMessagesPerSession =
      totalSessions > 0
        ? Math.round((totalMessageCount / totalSessions) * 10) / 10
        : 0;

    // Total messages from messages table
    const { count: totalMessages } = await supabase
      .from("messages")
      .select("*", { count: "exact", head: true });

    // Total JD analyses
    const { count: totalJDAnalyses } = await supabase
      .from("jd_analyses")
      .select("*", { count: "exact", head: true });

    // Device breakdown
    const deviceBreakdown = { mobile: 0, tablet: 0, desktop: 0 };
    for (const s of allSessions) {
      const dt = s.device_type as keyof typeof deviceBreakdown;
      if (dt in deviceBreakdown) {
        deviceBreakdown[dt]++;
      }
    }

    // Top questions — top 10 user messages by frequency
    const { data: userMessages } = await supabase
      .from("messages")
      .select("content")
      .eq("role", "user")
      .limit(1000);

    const questionCounts = new Map<string, number>();
    for (const m of userMessages || []) {
      const normalized = (m.content || "")
        .trim()
        .toLowerCase()
        .slice(0, 200);
      if (normalized.length < 3) continue;
      questionCounts.set(
        normalized,
        (questionCounts.get(normalized) || 0) + 1
      );
    }
    const topQuestions = Array.from(questionCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([question, count]) => ({ question, count }));

    // Hourly activity — sessions per hour
    const hourlyActivity = new Array(24).fill(0);
    for (const s of allSessions) {
      const hour = new Date(s.started_at).getHours();
      hourlyActivity[hour]++;
    }

    return NextResponse.json({
      totalSessions,
      todaySessions,
      weekSessions,
      avgMessagesPerSession,
      totalMessages: totalMessages || 0,
      totalJDAnalyses: totalJDAnalyses || 0,
      deviceBreakdown,
      topQuestions,
      hourlyActivity,
    });
  } catch (err) {
    console.error("Analytics error:", err);
    return NextResponse.json(
      { error: "Failed to fetch analytics." },
      { status: 500 }
    );
  }
}
