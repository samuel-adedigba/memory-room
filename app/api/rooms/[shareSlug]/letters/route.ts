import { NextRequest, NextResponse } from "next/server";
import { loadRoomWithPermissions } from "@/lib/roomAuth";
import { createLetterSchema } from "@/lib/validation";
import { Letter } from "@/models/Letter";
import { Room } from "@/models/Room";
import { generatePublicId, hashContributorToken } from "@/lib/tokens";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function GET(_req: NextRequest, { params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);
  if (!room) return NextResponse.json({ error: "Room not found.", code: "ROOM_NOT_FOUND" }, { status: 404 });
  if (permission === "none") {
    return NextResponse.json({ error: "Enter the room code first.", code: "ACCESS_REQUIRED" }, { status: 403 });
  }

  const letters = await Letter.find({ roomId: room._id, deletedAt: null })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json({
    items: letters.map((l: any) => ({
      publicId: l.publicId,
      title: l.title,
      recipientName: l.recipientName,
      authorName: l.authorName,
      style: l.style,
      letterDate: l.letterDate,
      createdAt: l.createdAt,
      preview: l.body.slice(0, 80),
    })),
  });
}

export async function POST(req: NextRequest, { params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);
  if (!room) return NextResponse.json({ error: "Room not found.", code: "ROOM_NOT_FOUND" }, { status: 404 });
  if (permission === "none") {
    return NextResponse.json({ error: "Enter the room code first.", code: "ACCESS_REQUIRED" }, { status: 403 });
  }

  const ip = getClientIp(req.headers);
  const rate = await checkRateLimit({ key: `letter:${room.shareSlug}:${ip}`, limit: 20, windowSeconds: 10 * 60 });
  if (!rate.allowed) {
    return NextResponse.json({ error: "Please slow down a little.", code: "RATE_LIMITED" }, { status: 429 });
  }

  const contributorToken = req.headers.get("x-contributor-token");
  if (!contributorToken) {
    return NextResponse.json(
      { error: "Missing contributor identity. Please refresh and try again.", code: "CONTRIBUTOR_TOKEN_REQUIRED" },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createLetterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check your letter before sending.", code: "VALIDATION_ERROR", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const letter = await Letter.create({
    ...parsed.data,
    publicId: generatePublicId("ltr"),
    roomId: room._id,
    contributorTokenHash: hashContributorToken(contributorToken),
  });

  await Room.findByIdAndUpdate(room._id, { $inc: { totalLetterCount: 1 } });

  return NextResponse.json(
    { letter: { publicId: letter.publicId, title: letter.title, style: letter.style } },
    { status: 201 }
  );
}
