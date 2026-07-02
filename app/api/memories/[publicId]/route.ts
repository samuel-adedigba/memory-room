import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Memory } from "@/models/Memory";
import { Room } from "@/models/Room";
import { updateMemorySchema } from "@/lib/validation";
import { getOwnerToken } from "@/lib/session";
import { verifyOwnerToken, verifyContributorToken } from "@/lib/tokens";
import { destroyCloudinaryAsset } from "@/lib/cloudinary";

async function authorize(publicId: string, req: NextRequest) {
  await connectToDatabase();
  const memory = await Memory.findOne({ publicId, deletedAt: null });
  if (!memory) return { memory: null, room: null, allowed: false };

  const room = await Room.findById(memory.roomId);
  if (!room) return { memory: null, room: null, allowed: false };

  const ownerToken = getOwnerToken(room.shareSlug);
  const isOwner = !!ownerToken && verifyOwnerToken(ownerToken, room.ownerTokenHash);

  const contributorToken = req.headers.get("x-contributor-token");
  const isContributor =
    !!contributorToken && verifyContributorToken(contributorToken, memory.contributorTokenHash);

  return { memory, room, allowed: isOwner || isContributor };
}

export async function PATCH(req: NextRequest, { params }: { params: { publicId: string } }) {
  const { memory, allowed } = await authorize(params.publicId, req);
  if (!memory) return NextResponse.json({ error: "Memory not found.", code: "NOT_FOUND" }, { status: 404 });
  if (!allowed) {
    return NextResponse.json(
      { error: "You can only edit memories you added.", code: "FORBIDDEN" },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = updateMemorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update.", code: "VALIDATION_ERROR" }, { status: 400 });
  }

  Object.assign(memory, parsed.data);
  await memory.save();

  return NextResponse.json({ memory: { publicId: memory.publicId, caption: memory.caption } });
}

export async function DELETE(req: NextRequest, { params }: { params: { publicId: string } }) {
  const { memory, room, allowed } = await authorize(params.publicId, req);
  if (!memory) return NextResponse.json({ error: "Memory not found.", code: "NOT_FOUND" }, { status: 404 });
  if (!allowed) {
    return NextResponse.json(
      { error: "You can only delete memories you added.", code: "FORBIDDEN" },
      { status: 403 }
    );
  }

  memory.deletedAt = new Date();
  await memory.save();

  // Best-effort remote cleanup; DB soft-delete is the source of truth so a
  // transient Cloudinary failure never leaves the UI in a broken state.
  try {
    await destroyCloudinaryAsset(memory.cloudinaryPublicId, memory.mediaType as "image" | "video");
  } catch {
    // Logged server-side in production; not fatal for the user-facing flow.
  }

  if (room) {
    await Room.findByIdAndUpdate(room._id, {
      $inc: { totalMediaCount: -1, storageUsageBytes: -memory.bytes },
    });
  }

  return NextResponse.json({ deleted: true });
}
