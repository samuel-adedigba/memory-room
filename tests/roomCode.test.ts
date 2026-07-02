import "./setupEnv";
import { describe, it, expect } from "vitest";
import { generateRoomCode, hashRoomCode, verifyRoomCode, generateShareSlug, generatePublicId } from "@/lib/tokens";

describe("room code generation", () => {
  it("produces codes in the expected human-friendly shape", () => {
    const code = generateRoomCode();
    expect(code).toMatch(/^[A-Z]+-[A-Z0-9]{4}-[A-Z0-9]{2}$/);
  });

  it("generates a large number of unique codes without collision", () => {
    const codes = new Set(Array.from({ length: 500 }, () => generateRoomCode()));
    // Not guaranteed to be perfectly unique with the word+segment scheme,
    // but collisions should be extremely rare at this sample size.
    expect(codes.size).toBeGreaterThan(490);
  });

  it("generates non-sequential, high-entropy share slugs and public ids", () => {
    const slugA = generateShareSlug();
    const slugB = generateShareSlug();
    expect(slugA).not.toEqual(slugB);
    expect(slugA.length).toBeGreaterThanOrEqual(10);

    const idA = generatePublicId("room");
    expect(idA.startsWith("room_")).toBe(true);
  });
});

describe("room code verification", () => {
  it("verifies a matching code against its hash", () => {
    const code = generateRoomCode();
    const hash = hashRoomCode(code);
    expect(verifyRoomCode(code, hash)).toBe(true);
  });

  it("is case-insensitive and trims whitespace", () => {
    const code = "BLOOM-7K9P-X4";
    const hash = hashRoomCode(code);
    expect(verifyRoomCode("  bloom-7k9p-x4  ", hash)).toBe(true);
  });

  it("rejects an incorrect code", () => {
    const hash = hashRoomCode("BLOOM-7K9P-X4");
    expect(verifyRoomCode("BLOOM-0000-00", hash)).toBe(false);
  });

  it("rejects a code that is a truncated version of the real one", () => {
    const hash = hashRoomCode("BLOOM-7K9P-X4");
    expect(verifyRoomCode("BLOOM-7K9P", hash)).toBe(false);
  });
});
