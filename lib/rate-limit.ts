const rateLimitMap = new Map<string, number[]>();

// Clean up old entries every 60 seconds
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of rateLimitMap.entries()) {
      const recent = timestamps.filter((t) => now - t < 60_000);
      if (recent.length === 0) {
        rateLimitMap.delete(key);
      } else {
        rateLimitMap.set(key, recent);
      }
    }
  }, 60_000);
}

export function checkRateLimit(
  identifier: string,
  limit: number
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const windowMs = 60_000; // 1 minute window

  const timestamps = rateLimitMap.get(identifier) ?? [];
  const recent = timestamps.filter((t) => now - t < windowMs);

  if (recent.length >= limit) {
    return { allowed: false, remaining: 0 };
  }

  recent.push(now);
  rateLimitMap.set(identifier, recent);

  return { allowed: true, remaining: limit - recent.length };
}
