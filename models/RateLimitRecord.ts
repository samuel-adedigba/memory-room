import { Schema, models, model } from "mongoose";

/**
 * Simple sliding-window-ish counter. `windowStart` has a TTL index so
 * stale records self-clean after an hour regardless of window length
 * used at the call site. Swap for Redis INCR/EXPIRE later — see
 * docs/ARCHITECTURE.md.
 */
const RateLimitRecordSchema = new Schema({
  key: { type: String, required: true, unique: true },
  windowStart: { type: Date, required: true, default: Date.now, expires: 3600 },
  count: { type: Number, required: true, default: 0 },
});

export const RateLimitRecord = models.RateLimitRecord || model("RateLimitRecord", RateLimitRecordSchema);
