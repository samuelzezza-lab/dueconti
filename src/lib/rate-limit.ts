const buckets = new Map<string, { count: number; resetAt: number }>();
const MAX_BUCKETS = 4000;

function pruneBuckets(now: number) {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, value] of buckets) {
    if (value.resetAt <= now) buckets.delete(key);
  }
  // Keep memory bounded even if requests arrive with many distinct source IPs.
  while (buckets.size > MAX_BUCKETS) {
    const oldestKey = buckets.keys().next().value;
    if (oldestKey === undefined) break;
    buckets.delete(oldestKey);
  }
}

export function bestEffortRateLimit(request: Request, scope: string, limit: number, windowMs: number) {
  // Cloudflare supplies this header at the edge. Do not trust client-controlled
  // X-Forwarded-For as a substitute when the trusted edge header is absent.
  const ip = request.headers.get("cf-connecting-ip")?.trim() || "unknown";
  const key = scope + ":" + ip;
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    pruneBuckets(now);
    return { allowed: true, retryAfter: 0 };
  }
  if (current.count >= limit) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)) };
  }
  current.count += 1;
  return { allowed: true, retryAfter: 0 };
}
