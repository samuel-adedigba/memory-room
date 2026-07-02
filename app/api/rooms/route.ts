import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Room } from "@/models/Room";
import { createRoomSchema } from "@/lib/validation";
import {
  generatePublicId,
  generateShareSlug,
  generateRoomCode,
  hashRoomCode,
  generateOwnerToken,
  hashOwnerToken,
} from "@/lib/tokens";
import { setOwnerCookie, setAccessCookie } from "@/lib/session";
import { generateRoomAccessToken } from "@/lib/tokens";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rate = await checkRateLimit({ key: `create-room:${ip}`, limit: 10, windowSeconds: 60 * 60 });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many rooms created recently. Please try again later.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createRoomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the room details.", code: "VALIDATION_ERROR", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  await connectToDatabase();

  const publicId = generatePublicId("room");
  let shareSlug = generateShareSlug();

  // Extremely unlikely collision, but guard anyway.
  for (let i = 0; i < 3; i++) {
    const clash = await Room.findOne({ shareSlug });
    if (!clash) break;
    shareSlug = generateShareSlug();
  }

  const roomCode = generateRoomCode();
  const ownerToken = generateOwnerToken();

  const room = await Room.create({
    publicId,
    shareSlug,
    roomCodeHash: hashRoomCode(roomCode),
    roomCodeDisplayHint: roomCode.replace(/[A-Z0-9](?=.{2})/gi, "•"),
    title: parsed.data.title,
    roomType: parsed.data.roomType,
    participantNames: parsed.data.participantNames,
    theme: parsed.data.theme,
    description: parsed.data.description,
    specialDates: parsed.data.specialDate ? [parsed.data.specialDate] : [],
    ownerTokenHash: hashOwnerToken(ownerToken),
  });

  setOwnerCookie(shareSlug, ownerToken);
  // The creator is automatically granted room access too.
  setAccessCookie(shareSlug, generateRoomAccessToken());

  return NextResponse.json(
    {
      room: {
        publicId: room.publicId,
        shareSlug: room.shareSlug,
        title: room.title,
        theme: room.theme,
      },
      roomCode, // shown ONCE at creation time — never retrievable again
      shareUrl: `${process.env.NEXT_PUBLIC_APP_URL}/r/${room.shareSlug}`,
    },
    { status: 201 }
  );
}
