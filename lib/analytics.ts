// Thin PostHog wrapper — no-ops if NEXT_PUBLIC_POSTHOG_KEY not set
export function trackEvent(
  event: string,
  properties?: Record<string, unknown>
) {
  if (typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return;
  // PostHog capture - only if loaded
  const posthog = (window as unknown as Record<string, unknown>).posthog as
    | { capture?: (event: string, properties?: Record<string, unknown>) => void }
    | undefined;
  if (posthog?.capture) {
    posthog.capture(event, properties);
  }
}
