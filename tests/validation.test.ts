import "./setupEnv";
import { describe, it, expect } from "vitest";
import {
  createRoomSchema,
  createLetterSchema,
  createMemorySchema,
  validateFileServerSide,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
} from "@/lib/validation";

describe("room creation validation", () => {
  const base = {
    title: "Tomi & Ada's Little Space",
    roomType: "couple" as const,
    participantNames: ["Tomi", "Ada"],
    theme: "soft-pink-diary",
  };

  it("accepts a valid room", () => {
    expect(createRoomSchema.safeParse(base).success).toBe(true);
  });

  it("rejects a room with fewer than two participant names", () => {
    const result = createRoomSchema.safeParse({ ...base, participantNames: ["Tomi"] });
    expect(result.success).toBe(false);
  });

  it("rejects a room with more than five participant names", () => {
    const result = createRoomSchema.safeParse({
      ...base,
      participantNames: ["A", "B", "C", "D", "E", "F"],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a missing title", () => {
    const result = createRoomSchema.safeParse({ ...base, title: "" });
    expect(result.success).toBe(false);
  });
});

describe("letter creation validation", () => {
  it("accepts a well-formed letter", () => {
    const result = createLetterSchema.safeParse({
      title: "Happy Anniversary",
      recipientName: "Ada",
      authorName: "Tomi",
      body: "Every year with you feels like the first.",
      style: "classic-handwritten",
    });
    expect(result.success).toBe(true);
  });

  it("rejects an empty letter body", () => {
    const result = createLetterSchema.safeParse({
      title: "Untitled",
      recipientName: "Ada",
      authorName: "Tomi",
      body: "",
      style: "classic-handwritten",
    });
    expect(result.success).toBe(false);
  });

  it("blocks obvious script injection in the body", () => {
    const result = createLetterSchema.safeParse({
      title: "Untitled",
      recipientName: "Ada",
      authorName: "Tomi",
      body: "<script>alert(1)</script>",
      style: "classic-handwritten",
    });
    expect(result.success).toBe(false);
  });
});

describe("memory metadata validation", () => {
  const validMemory = {
    mediaType: "image" as const,
    cloudinaryPublicId: "memory-room/abc/mem_123",
    optimizedUrl: "https://res.cloudinary.com/demo/image/upload/mem_123.jpg",
    thumbnailUrl: "https://res.cloudinary.com/demo/image/upload/c_fill,w_500,h_500/mem_123.jpg",
    downloadUrl: "https://res.cloudinary.com/demo/image/upload/mem_123.jpg",
    originalFilename: "beach-day.jpg",
    bytes: 2_000_000,
    mimeType: "image/jpeg",
  };

  it("accepts valid memory metadata", () => {
    expect(createMemorySchema.safeParse(validMemory).success).toBe(true);
  });

  it("rejects a non-URL for optimizedUrl", () => {
    const result = createMemorySchema.safeParse({ ...validMemory, optimizedUrl: "not-a-url" });
    expect(result.success).toBe(false);
  });
});

describe("upload signature authorization / file validation", () => {
  it("accepts an image under the size limit with an allowed mime type", () => {
    const result = validateFileServerSide({
      mediaType: "image",
      originalFilename: "photo.jpg",
      mimeType: "image/jpeg",
      bytes: MAX_IMAGE_BYTES - 1,
    });
    expect(result.ok).toBe(true);
  });

  it("rejects an image over the 15 MB limit even if the client claims otherwise", () => {
    const result = validateFileServerSide({
      mediaType: "image",
      originalFilename: "photo.jpg",
      mimeType: "image/jpeg",
      bytes: MAX_IMAGE_BYTES + 1,
    });
    expect(result.ok).toBe(false);
  });

  it("rejects a disallowed mime type such as application/zip disguised as an image", () => {
    const result = validateFileServerSide({
      mediaType: "image",
      originalFilename: "not-a-photo.zip",
      mimeType: "application/zip",
      bytes: 1000,
    });
    expect(result.ok).toBe(false);
  });

  it("rejects a video over the 100 MB limit", () => {
    const result = validateFileServerSide({
      mediaType: "video",
      originalFilename: "clip.mp4",
      mimeType: "video/mp4",
      bytes: MAX_VIDEO_BYTES + 1,
    });
    expect(result.ok).toBe(false);
  });
});
