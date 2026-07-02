import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Room } from "@/models/Room";
import { enterRoomSchema } from "@/lib/validation";
import { verifyRoomCode, generateRoomAccessToken } from "@/lib/tokens";
import { setAccessCookie } from "@/lib/session";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  // Deliberately strict: room codes are the only "secret" guarding a room,
  // so brute-force attempts must be throttled hard.
  const rate = await checkRateLimit({ key: `enter-room:${ip}`, limit: 8, windowSeconds: 5 * 60 });
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "Too many attempts. Please wait a few minutes before trying again.",
        code: "RATE_LIMITED",
        retryAfterSeconds: rate.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = enterRoomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please enter a valid room code.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  await connectToDatabase();

  const query = parsed.data.shareSlug
    ? { shareSlug: parsed.data.shareSlug }
    : {}; // if no slug hint, we still must scan by code — see note below

  // Room codes are hashed, so we can't look up "by code" directly. When a
  // shareSlug is present (e.g. from a QR link) we verify code against that
  // specific room. When only a bare code is typed in on /enter, we ask the
  // client to also send the slug if they arrived via link; otherwise we
  // fall back to checking recently-active rooms is NOT viable at scale —
  // in production, encode the slug into the printed/QR code alongside the
  // human code so lookups are always O(1). Documented in docs/DECISIONS.md.
  if (!parsed.data.shareSlug) {
    return NextResponse.json(
      {
        error: "This room code needs to be opened from its room link or QR code.",
        code: "SLUG_REQUIRED",
      },
      { status: 400 }
    );
  }

  const room = await Room.findOne(query);
  if (!room || room.archivedAt) {
    return NextResponse.json(
      { error: "We couldn't find that memory room. Double-check your code and try again.", code: "ROOM_NOT_FOUND" },
      { status: 404 }
    );
  }

  const valid = verifyRoomCode(parsed.data.roomCode, room.roomCodeHash);
  if (!valid) {
    return NextResponse.json(
      { error: "That code doesn't match this room.", code: "INVALID_CODE" },
      { status: 401 }
    );
  }

  setAccessCookie(room.shareSlug, generateRoomAccessToken());

  return NextResponse.json({
    room: {
      shareSlug: room.shareSlug,
      title: room.title,
      theme: room.theme,
    },
  });
}
