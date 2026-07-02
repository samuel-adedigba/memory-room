import { RateLimitRecord } from "@/models/RateLimitRecord";
import { connectToDatabase } from "@/lib/db";

/**
 * MVP rate limiter backed by a MongoDB collection with a TTL index.
 * The interface is intentionally small so a Redis-backed implementation
 * (e.g. using INCR + EXPIRE) can be swapped in later without touching
 * call sites — see docs/ARCHITECTURE.md "Scaling path".
 */
type RateLimitOptions = {
  key: string; // e.g. `enter-room:<ip>` or `upload:<shareSlug>:<ip>`
  limit: number;
  windowSeconds: number;
};

export async function checkRateLimit({ key, limit, windowSeconds }: RateLimitOptions) {
  await connectToDatabase();
  const windowStart = new Date(Date.now() - windowSeconds * 1000);

  const existing = await RateLimitRecord.findOne({ key });

  if (!existing || existing.windowStart < windowStart) {
    await RateLimitRecord.findOneAndUpdate(
      { key },
      { key, windowStart: new Date(), count: 1 },
      { upsert: true }
    );
    return { allowed: true, remaining: limit - 1 };
  }

  if (existing.count >= limit) {
    const retryAfterMs = existing.windowStart.getTime() + windowSeconds * 1000 - Date.now();
    return { allowed: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }

  existing.count += 1;
  await existing.save();
  return { allowed: true, remaining: limit - existing.count };
}

export function getClientIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "unknown";
}
