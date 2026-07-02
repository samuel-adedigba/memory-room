import { connectToDatabase } from "@/lib/db";
import { Room } from "@/models/Room";
import { getOwnerToken, getAccessToken } from "@/lib/session";
import { verifyOwnerToken } from "@/lib/tokens";

/**
 * Loads a room by its opaque shareSlug and determines the caller's
 * permission level purely from cookies — no accounts involved.
 *
 * - notFound: no such room, or it's archived
 * - viewer: has a valid room-access cookie for this room
 * - owner: has a valid owner cookie whose token hashes to this room's
 *   ownerTokenHash
 * - none: room exists but caller has neither cookie (e.g. shared link
 *   opened without ever completing "Open Memory Room")
 */
export async function loadRoomWithPermissions(shareSlug: string) {
  await connectToDatabase();
  const room = await Room.findOne({ shareSlug });

  if (!room || room.archivedAt) {
    return { room: null, permission: "notFound" as const };
  }

  const ownerToken = getOwnerToken(shareSlug);
  const isOwner = !!ownerToken && verifyOwnerToken(ownerToken, room.ownerTokenHash);
  if (isOwner) {
    return { room, permission: "owner" as const };
  }

  const accessToken = getAccessToken(shareSlug);
  if (accessToken) {
    return { room, permission: "viewer" as const };
  }

  return { room, permission: "none" as const };
}
