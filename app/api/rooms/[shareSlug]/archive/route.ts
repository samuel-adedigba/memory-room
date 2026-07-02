import { NextRequest, NextResponse } from "next/server";
import { loadRoomWithPermissions } from "@/lib/roomAuth";

export async function POST(_req: NextRequest, { params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);

  if (!room) {
    return NextResponse.json({ error: "Room not found.", code: "ROOM_NOT_FOUND" }, { status: 404 });
  }
  if (permission !== "owner") {
    return NextResponse.json(
      { error: "Only the room owner can archive this room.", code: "OWNER_ONLY" },
      { status: 403 }
    );
  }

  room.archivedAt = new Date();
  await room.save();

  return NextResponse.json({ archived: true });
}
