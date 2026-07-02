import { NextRequest, NextResponse } from "next/server";
import { loadRoomWithPermissions } from "@/lib/roomAuth";
import { uploadSignatureSchema, validateFileServerSide } from "@/lib/validation";
import { createUploadSignature } from "@/lib/cloudinary";
import { generatePublicId } from "@/lib/tokens";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(req: NextRequest, { params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);

  if (!room) {
    return NextResponse.json({ error: "Room not found.", code: "ROOM_NOT_FOUND" }, { status: 404 });
  }
  if (permission === "none") {
    return NextResponse.json(
      { error: "Enter the room code to add memories here.", code: "ACCESS_REQUIRED" },
      { status: 403 }
    );
  }

  const ip = getClientIp(req.headers);
  const rate = await checkRateLimit({
    key: `upload:${room.shareSlug}:${ip}`,
    limit: 40,
    windowSeconds: 10 * 60,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "You're uploading quite fast — please slow down a little.", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = uploadSignatureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "That file doesn't look valid.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  // Server-side authority on size/type — never trust the client alone.
  const check = validateFileServerSide(parsed.data);
  if (!check.ok) {
    return NextResponse.json({ error: check.message, code: "FILE_REJECTED" }, { status: 422 });
  }

  const cloudinaryPublicId = generatePublicId("mem");
  const signature = createUploadSignature({
    folder: `memory-room/${room.shareSlug}`,
    publicId: cloudinaryPublicId,
    resourceType: parsed.data.mediaType,
  });

  return NextResponse.json({ signature });
}
