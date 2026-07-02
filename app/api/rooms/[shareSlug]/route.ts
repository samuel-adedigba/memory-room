import { NextRequest, NextResponse } from "next/server";
import { loadRoomWithPermissions } from "@/lib/roomAuth";
import { updateRoomSchema } from "@/lib/validation";
import { Memory } from "@/models/Memory";
import { Letter } from "@/models/Letter";

export async function GET(_req: NextRequest, { params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);

  if (!room) {
    return NextResponse.json({ error: "Room not found.", code: "ROOM_NOT_FOUND" }, { status: 404 });
  }
  if (permission === "none") {
    return NextResponse.json(
      { error: "Enter the room code to open this room.", code: "ACCESS_REQUIRED" },
      { status: 403 }
    );
  }

  const [mediaCount, letterCount] = await Promise.all([
    Memory.countDocuments({ roomId: room._id, deletedAt: null }),
    Letter.countDocuments({ roomId: room._id, deletedAt: null }),
  ]);

  return NextResponse.json({
    room: {
      publicId: room.publicId,
      shareSlug: room.shareSlug,
      title: room.title,
      roomType: room.roomType,
      participantNames: room.participantNames,
      description: room.description,
      theme: room.theme,
      coverMediaId: room.coverMediaId,
      specialDates: room.specialDates,
      createdAt: room.createdAt,
      memoryCount: mediaCount,
      letterCount: letterCount,
      isOwner: permission === "owner",
      roomCodeDisplayHint: permission === "owner" ? room.roomCodeDisplayHint : undefined,
    },
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);

  if (!room) {
    return NextResponse.json({ error: "Room not found.", code: "ROOM_NOT_FOUND" }, { status: 404 });
  }
  if (permission !== "owner") {
    return NextResponse.json(
      { error: "Only the room owner can change these settings.", code: "OWNER_ONLY" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = updateRoomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check your room settings.", code: "VALIDATION_ERROR", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  Object.assign(room, parsed.data);
  await room.save();

  return NextResponse.json({ room: { title: room.title, theme: room.theme, description: room.description } });
}
