import { z } from "zod";
import { THEME_IDS } from "@/lib/themes";

// Reused fragments -----------------------------------------------------

const nickname = z
  .string()
  .trim()
  .min(1, "Please enter a name")
  .max(40, "Names must be under 40 characters");

const safeText = (max: number, min = 0) =>
  z
    .string()
    .trim()
    .min(min, min > 0 ? "This can't be empty" : undefined)
    .max(max, `Must be under ${max} characters`)
    // Block obvious script injection at the validation layer. Output is
    // also escaped at render time (React escapes by default) and any
    // rich text is sanitized server-side before persisting.
    .refine((val) => !/<script/i.test(val), "That content isn't allowed here");

export const specialDateSchema = z.object({
  label: z.enum(["anniversary", "birthday", "friendship-date", "graduation", "other"]),
  customLabel: z.string().trim().max(60).optional(),
  date: z.coerce.date(),
});

// Room -------------------------------------------------------------------

export const createRoomSchema = z.object({
  title: z.string().trim().min(2, "Give your room a title").max(80),
  roomType: z.enum(["friends", "couple", "family", "classmates", "other"]),
  participantNames: z
    .array(nickname)
    .min(2, "Add at least two names")
    .max(5, "MVP supports up to five names"),
  theme: z.enum(THEME_IDS as [string, ...string[]]).default("soft-pink-diary"),
  description: safeText(300).optional(),
  specialDate: specialDateSchema.optional(),
});
export type CreateRoomInput = z.infer<typeof createRoomSchema>;

export const enterRoomSchema = z.object({
  roomCode: z
    .string()
    .trim()
    .min(4, "Enter your room code")
    .max(20, "That code looks too long"),
  shareSlug: z.string().trim().max(30).optional(),
});
export type EnterRoomInput = z.infer<typeof enterRoomSchema>;

export const updateRoomSchema = z.object({
  title: z.string().trim().min(2).max(80).optional(),
  description: safeText(300).optional(),
  theme: z.enum(THEME_IDS as [string, ...string[]]).optional(),
  coverMediaId: z.string().trim().optional(),
  specialDates: z.array(specialDateSchema).max(20).optional(),
});
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;

// Memories -----------------------------------------------------------------

export const uploadSignatureSchema = z.object({
  mediaType: z.enum(["image", "video"]),
  originalFilename: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(3).max(100),
  bytes: z.number().int().positive(),
});
export type UploadSignatureInput = z.infer<typeof uploadSignatureSchema>;

const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const ALLOWED_VIDEO_MIME = ["video/mp4", "video/quicktime", "video/webm"];
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
export const MAX_VIDEO_DURATION_SECONDS = 5 * 60; // 5 minutes

export function validateFileServerSide(input: UploadSignatureInput) {
  if (input.mediaType === "image") {
    if (!ALLOWED_IMAGE_MIME.includes(input.mimeType)) {
      return { ok: false as const, message: "That image format isn't supported. Try JPG, PNG, WEBP, or HEIC." };
    }
    if (input.bytes > MAX_IMAGE_BYTES) {
      return { ok: false as const, message: "Images must be 15 MB or smaller." };
    }
  } else {
    if (!ALLOWED_VIDEO_MIME.includes(input.mimeType)) {
      return { ok: false as const, message: "That video format isn't supported. Try MP4, MOV, or WEBM." };
    }
    if (input.bytes > MAX_VIDEO_BYTES) {
      return { ok: false as const, message: "Videos must be 100 MB or smaller." };
    }
  }
  return { ok: true as const };
}

export const createMemorySchema = z.object({
  mediaType: z.enum(["image", "video"]),
  cloudinaryPublicId: z.string().trim().min(1),
  optimizedUrl: z.string().url(),
  thumbnailUrl: z.string().url(),
  downloadUrl: z.string().url(),
  originalFilename: z.string().trim().max(200),
  bytes: z.number().int().positive(),
  mimeType: z.string().trim().max(100),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  duration: z.number().positive().max(MAX_VIDEO_DURATION_SECONDS + 5).optional(),
  caption: safeText(500).optional(),
  contributorName: nickname.optional(),
  memoryDate: z.coerce.date().optional(),
});
export type CreateMemoryInput = z.infer<typeof createMemorySchema>;

export const updateMemorySchema = z.object({
  caption: safeText(500).optional(),
  memoryDate: z.coerce.date().optional(),
});

// Letters ------------------------------------------------------------------

export const LETTER_STYLES = [
  "classic-handwritten",
  "soft-pink-note",
  "lavender-stationery",
  "golden-postcard",
  "minimal-typewriter",
] as const;

export const createLetterSchema = z.object({
  title: z.string().trim().min(1, "Give your letter a title").max(100),
  recipientName: nickname,
  authorName: nickname,
  body: safeText(4000, 1),
  style: z.enum(LETTER_STYLES).default("classic-handwritten"),
  letterDate: z.coerce.date().optional(),
});
export type CreateLetterInput = z.infer<typeof createLetterSchema>;

export const updateLetterSchema = createLetterSchema.partial();

// Report ---------------------------------------------------------------

export const reportSchema = z.object({
  shareSlug: z.string().trim().max(30).optional(),
  reason: z.enum(["inappropriate-content", "harassment", "spam", "other"]),
  details: safeText(1000).optional(),
  contactEmail: z.string().trim().email().optional().or(z.literal("")),
});
export type ReportInput = z.infer<typeof reportSchema>;
