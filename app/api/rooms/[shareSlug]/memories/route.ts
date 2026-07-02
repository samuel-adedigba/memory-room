import { NextRequest, NextResponse } from "next/server";
import { loadRoomWithPermissions } from "@/lib/roomAuth";
import { createMemorySchema } from "@/lib/validation";
import { Memory } from "@/models/Memory";
import { Room } from "@/models/Room";
import { generatePublicId, hashContributorToken } from "@/lib/tokens";

export async function GET(req: NextRequest, { params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);
  if (!room) return NextResponse.json({ error: "Room not found.", code: "ROOM_NOT_FOUND" }, { status: 404 });
  if (permission === "none") {
    return NextResponse.json({ error: "Enter the room code first.", code: "ACCESS_REQUIRED" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(48, Math.max(1, parseInt(searchParams.get("pageSize") ?? "24", 10) || 24));
  const mediaType = searchParams.get("mediaType"); // "image" | "video" | null
  const sort = searchParams.get("sort") === "memoryDate" ? "memoryDate" : "createdAt";

  const filter: Record<string, unknown> = { roomId: room._id, deletedAt: null };
  if (mediaType === "image" || mediaType === "video") filter.mediaType = mediaType;

  const [items, total] = await Promise.all([
    Memory.find(filter)
      .sort({ [sort]: -1, createdAt: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .lean(),
    Memory.countDocuments(filter),
  ]);

  return NextResponse.json({
    items: items.map(serializeMemory),
    page,
    pageSize,
    total,
    hasMore: page * pageSize < total,
  });
}

export async function POST(req: NextRequest, { params }: { params: { shareSlug: string } }) {
  const { room, permission } = await loadRoomWithPermissions(params.shareSlug);
  if (!room) return NextResponse.json({ error: "Room not found.", code: "ROOM_NOT_FOUND" }, { status: 404 });
  if (permission === "none") {
    return NextResponse.json({ error: "Enter the room code first.", code: "ACCESS_REQUIRED" }, { status: 403 });
  }

  const contributorToken = req.headers.get("x-contributor-token");
  if (!contributorToken) {
    return NextResponse.json(
      { error: "Missing contributor identity. Please refresh and try again.", code: "CONTRIBUTOR_TOKEN_REQUIRED" },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createMemorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "That memory couldn't be saved.", code: "VALIDATION_ERROR", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const memory = await Memory.create({
    ...parsed.data,
    publicId: generatePublicId("mmy"),
    roomId: room._id,
    contributorTokenHash: hashContributorToken(contributorToken),
  });

  await Room.findByIdAndUpdate(room._id, {
    $inc: { totalMediaCount: 1, storageUsageBytes: parsed.data.bytes },
  });

  return NextResponse.json({ memory: serializeMemory(memory.toObject()) }, { status: 201 });
}

function serializeMemory(m: any) {
  return {
    publicId: m.publicId,
    mediaType: m.mediaType,
    optimizedUrl: m.optimizedUrl,
    thumbnailUrl: m.thumbnailUrl,
    downloadUrl: m.downloadUrl,
    caption: m.caption,
    contributorName: m.contributorName,
    width: m.width,
    height: m.height,
    duration: m.duration,
    memoryDate: m.memoryDate,
    createdAt: m.createdAt,
  };
}
