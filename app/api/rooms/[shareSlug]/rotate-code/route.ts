import { NextRequest, NextResponse } from "next/server";
import { loadRoomWithPermissions } from "@/lib/roomAuth";
import { generateRoomCode, hashRoomCode } from "@/lib/tokens";

export async function POST(_req: NextRequest, { params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);

  if (!room) {
    return NextResponse.json({ error: "Room not found.", code: "ROOM_NOT_FOUND" }, { status: 404 });
  }
  if (permission !== "owner") {
    return NextResponse.json(
      { error: "Only the room owner can rotate the room code.", code: "OWNER_ONLY" },
      { status: 403 }
    );
  }

  const newCode = generateRoomCode();
  room.roomCodeHash = hashRoomCode(newCode);
  room.roomCodeDisplayHint = newCode.replace(/[A-Z0-9](?=.{2})/gi, "•");
  await room.save();

  return NextResponse.json({
    roomCode: newCode, // shown once — the old code stops working immediately
    warning: "Anyone using the old code will lose access. Share the new code and QR code with your people.",
  });
}
