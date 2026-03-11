"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface AnalyticsData {
  totalSessions: number;
  todaySessions: number;
  weekSessions: number;
  avgMessagesPerSession: number;
  totalMessages: number;
  totalJDAnalyses: number;
  deviceBreakdown: { mobile: number; tablet: number; desktop: number };
  topQuestions: Array<{ question: string; count: number }>;
  hourlyActivity: number[];
}

const STORAGE_KEY = "insights_password";

export default function InsightsPage() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AnalyticsData | null>(null);

  const fetchAnalytics = useCallback(async (pw: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/analytics", {
        headers: { Authorization: `Bearer ${pw}` },
      });
      if (res.status === 401) {
        setError("Invalid password.");
        setAuthenticated(false);
        sessionStorage.removeItem(STORAGE_KEY);
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const analytics = await res.json();
      setData(analytics);
      setAuthenticated(true);
      sessionStorage.setItem(STORAGE_KEY, pw);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Check sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      setPassword(stored);
      fetchAnalytics(stored);
    }
  }, [fetchAnalytics]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    fetchAnalytics(password.trim());
  };

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background-dark)]">
        <Card className="w-full max-w-sm border-[var(--border-dark)] bg-[var(--surface-dark)]">
          <CardHeader>
            <CardTitle className="text-[var(--foreground-light)]">
              Analytics Dashboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="border-[var(--border-dark)] bg-[var(--background-dark)] text-[var(--foreground-light)] placeholder:text-[var(--muted-dark)]"
                autoFocus
              />
              {error && (
                <p className="text-sm text-[var(--destructive)]">{error}</p>
              )}
              <Button
                type="submit"
                disabled={loading}
                className="bg-[var(--accent-yellow)] text-[var(--foreground)] hover:bg-[var(--accent-yellow-hover)]"
              >
                {loading ? "Verifying..." : "Access Dashboard"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background-dark)]">
        <p className="text-[var(--muted)]">Loading analytics...</p>
      </div>
    );
  }

  const maxHourly = Math.max(...data.hourlyActivity, 1);
  const deviceTotal =
    data.deviceBreakdown.desktop +
    data.deviceBreakdown.mobile +
    data.deviceBreakdown.tablet || 1;

  return (
    <div className="min-h-screen bg-[var(--background-dark)] px-4 py-8 sm:px-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1
            className="text-2xl font-bold text-[var(--foreground-light)]"
            style={{ letterSpacing: "var(--ls-heading)" }}
          >
            Insights
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Conversation analytics for your digital twin
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => fetchAnalytics(password)}
          className="text-[var(--muted)] hover:text-[var(--foreground-light)]"
        >
          Refresh
        </Button>
      </header>

      {/* Metric cards */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Conversations"
          value={data.totalSessions}
          sub={`${data.todaySessions} today / ${data.weekSessions} this week`}
        />
        <MetricCard
          title="Avg Messages / Session"
          value={data.avgMessagesPerSession}
        />
        <MetricCard title="Total Messages" value={data.totalMessages} />
        <MetricCard title="JD Analyses" value={data.totalJDAnalyses} />
      </div>

      {/* Device breakdown + hourly activity */}
      <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Device breakdown */}
        <Card className="border-[var(--border-dark)] bg-[var(--surface-dark)]">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-[var(--muted)]">
              Device Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <DeviceBar
                label="Desktop"
                count={data.deviceBreakdown.desktop}
                total={deviceTotal}
              />
              <DeviceBar
                label="Mobile"
                count={data.deviceBreakdown.mobile}
                total={deviceTotal}
              />
              <DeviceBar
                label="Tablet"
                count={data.deviceBreakdown.tablet}
                total={deviceTotal}
              />
            </div>
          </CardContent>
        </Card>

        {/* Hourly activity */}
        <Card className="border-[var(--border-dark)] bg-[var(--surface-dark)]">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-[var(--muted)]">
              Hourly Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex h-32 items-end gap-[2px]">
              {data.hourlyActivity.map((count, hour) => (
                <div
                  key={hour}
                  className="group relative flex-1"
                  title={`${hour}:00 — ${count} sessions`}
                >
                  <div
                    className="w-full rounded-t-sm bg-[var(--accent-yellow)] opacity-80 transition-opacity hover:opacity-100"
                    style={{
                      height: `${(count / maxHourly) * 100}%`,
                      minHeight: count > 0 ? "2px" : "0",
                    }}
                  />
                  {/* Hour label every 6 hours */}
                  {hour % 6 === 0 && (
                    <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-[var(--muted-dark)]">
                      {hour}
                    </span>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-6 text-right text-[10px] text-[var(--muted-dark)]">
              Hour of day (UTC)
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top questions */}
      <Card className="border-[var(--border-dark)] bg-[var(--surface-dark)]">
        <CardHeader>
          <CardTitle className="text-sm font-medium text-[var(--muted)]">
            Top Questions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.topQuestions.length === 0 ? (
            <p className="text-sm text-[var(--muted-dark)]">
              No questions recorded yet.
            </p>
          ) : (
            <ol className="space-y-2">
              {data.topQuestions.map((q, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 text-sm"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-yellow)] text-[10px] font-bold text-[var(--foreground)]">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-[var(--foreground-light)]">
                    {q.question}
                  </span>
                  <span className="shrink-0 text-[var(--muted-dark)]">
                    {q.count}x
                  </span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({
  title,
  value,
  sub,
}: {
  title: string;
  value: number;
  sub?: string;
}) {
  return (
    <Card className="border-[var(--border-dark)] bg-[var(--surface-dark)]">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-[var(--muted)]">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p
          className="text-3xl font-bold text-[var(--foreground-light)]"
          style={{ letterSpacing: "var(--ls-heading)" }}
        >
          {value}
        </p>
        {sub && (
          <p className="mt-1 text-xs text-[var(--muted-dark)]">{sub}</p>
        )}
      </CardContent>
    </Card>
  );
}

function DeviceBar({
  label,
  count,
  total,
}: {
  label: string;
  count: number;
  total: number;
}) {
  const pct = Math.round((count / total) * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-[var(--foreground-light)]">{label}</span>
        <span className="text-[var(--muted-dark)]">
          {count} ({pct}%)
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[var(--background-dark)]">
        <div
          className="h-full rounded-full bg-[var(--accent-yellow)] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
