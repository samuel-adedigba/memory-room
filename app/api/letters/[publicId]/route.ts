import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Letter } from "@/models/Letter";
import { Room } from "@/models/Room";
import { updateLetterSchema } from "@/lib/validation";
import { getOwnerToken, getAccessToken } from "@/lib/session";
import { verifyOwnerToken, verifyContributorToken } from "@/lib/tokens";

async function loadLetterAndRoom(publicId: string) {
  await connectToDatabase();
  const letter = await Letter.findOne({ publicId, deletedAt: null });
  if (!letter) return { letter: null, room: null };
  const room = await Room.findById(letter.roomId);
  return { letter, room };
}

export async function GET(_req: NextRequest, { params }: { params: { publicId: string } }) {
  const { letter, room } = await loadLetterAndRoom(params.publicId);
  if (!letter || !room) return NextResponse.json({ error: "Letter not found.", code: "NOT_FOUND" }, { status: 404 });

  const ownerToken = getOwnerToken(room.shareSlug);
  const isOwner = !!ownerToken && verifyOwnerToken(ownerToken, room.ownerTokenHash);
  const hasAccess = isOwner || !!getAccessToken(room.shareSlug);

  if (!hasAccess) {
    return NextResponse.json({ error: "Enter the room code first.", code: "ACCESS_REQUIRED" }, { status: 403 });
  }

  return NextResponse.json({
    letter: {
      publicId: letter.publicId,
      title: letter.title,
      recipientName: letter.recipientName,
      authorName: letter.authorName,
      body: letter.body,
      style: letter.style,
      letterDate: letter.letterDate,
      createdAt: letter.createdAt,
    },
    shareSlug: room.shareSlug,
  });
}

async function authorize(publicId: string, req: NextRequest) {
  const { letter, room } = await loadLetterAndRoom(publicId);
  if (!letter || !room) return { letter: null, room: null, allowed: false };

  const ownerToken = getOwnerToken(room.shareSlug);
  const isOwner = !!ownerToken && verifyOwnerToken(ownerToken, room.ownerTokenHash);

  const contributorToken = req.headers.get("x-contributor-token");
  const isContributor =
    !!contributorToken && verifyContributorToken(contributorToken, letter.contributorTokenHash);

  return { letter, room, allowed: isOwner || isContributor };
}

export async function PATCH(req: NextRequest, { params }: { params: { publicId: string } }) {
  const { letter, allowed } = await authorize(params.publicId, req);
  if (!letter) return NextResponse.json({ error: "Letter not found.", code: "NOT_FOUND" }, { status: 404 });
  if (!allowed) {
    return NextResponse.json({ error: "You can only edit letters you wrote.", code: "FORBIDDEN" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updateLetterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check your letter.", code: "VALIDATION_ERROR" }, { status: 400 });
  }

  Object.assign(letter, parsed.data);
  await letter.save();

  return NextResponse.json({ letter: { publicId: letter.publicId } });
}

export async function DELETE(req: NextRequest, { params }: { params: { publicId: string } }) {
  const { letter, room, allowed } = await authorize(params.publicId, req);
  if (!letter) return NextResponse.json({ error: "Letter not found.", code: "NOT_FOUND" }, { status: 404 });
  if (!allowed) {
    return NextResponse.json({ error: "You can only delete letters you wrote.", code: "FORBIDDEN" }, { status: 403 });
  }

  letter.deletedAt = new Date();
  await letter.save();

  if (room) await Room.findByIdAndUpdate(room._id, { $inc: { totalLetterCount: -1 } });

  return NextResponse.json({ deleted: true });
}
