const buckets = new Map<string, { count: number; resetAt: number }>();

export function bestEffortRateLimit(request: Request, scope: string, limit: number, windowMs: number) {
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const key = scope + ":" + ip;
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfter: 0 };
  }
  if (current.count >= limit) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) };
  }
  current.count += 1;
  if (buckets.size > 4000) {
    for (const [bucket, value] of buckets) if (value.resetAt <= now) buckets.delete(bucket);
  }
  return { allowed: true, retryAfter: 0 };
}
