import { randomBytes, createHmac, timingSafeEqual } from "crypto";
import { nanoid, customAlphabet } from "nanoid";

/**
 * Memory Room has no user accounts. Instead we use three kinds of
 * high-entropy secrets:
 *
 *  - ownerToken: proves the holder created the room. Stored only in an
 *    HttpOnly cookie on the creator's browser. We store a SALTED HMAC
 *    hash of it in the DB (roomOwnerTokenHash), never the raw value.
 *  - roomAccessToken: proves the holder successfully entered a room via
 *    a valid room code. Stored in a signed HttpOnly cookie, scoped to
 *    that room's shareSlug.
 *  - contributorToken: a lightweight per-browser id that lets someone
 *    edit/delete only the memories/letters they personally added.
 *    Stored in localStorage on the client (not a cookie, not secret-grade),
 *    and we store its HMAC hash next to each contribution.
 */

const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O/1/I ambiguity
const codeSegment = customAlphabet(alphabet, 4);

export function generatePublicId(prefix: string) {
  return `${prefix}_${nanoid(14)}`;
}

export function generateShareSlug() {
  // Opaque, non-sequential, URL-safe. Never derived from the title.
  return nanoid(12);
}

/** Human-friendly room code, e.g. BLOOM-7K9P-X4 */
const WORDS = [
  "BLOOM", "GLOW", "NOOK", "WARM", "DUSK", "SAGE", "FERN", "MOSS",
  "TIDE", "DAWN", "PEAR", "PLUM", "IVY", "REST", "COVE", "WISP",
];

export function generateRoomCode() {
  const word = WORDS[Math.floor(Math.random() * WORDS.length)];
  return `${word}-${codeSegment()}-${codeSegment().slice(0, 2)}`;
}

function normalizeCode(code: string) {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

function hmac(secret: string, value: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function hashRoomCode(code: string) {
  const secret = requireSecret("ROOM_TOKEN_SECRET");
  return hmac(secret, normalizeCode(code));
}

export function verifyRoomCode(code: string, hash: string) {
  const candidate = hashRoomCode(code);
  return safeEqual(candidate, hash);
}

export function generateOwnerToken() {
  return randomBytes(32).toString("hex");
}

export function hashOwnerToken(token: string) {
  const secret = requireSecret("OWNER_TOKEN_SECRET");
  return hmac(secret, token);
}

export function verifyOwnerToken(token: string, hash: string) {
  return safeEqual(hashOwnerToken(token), hash);
}

export function generateContributorToken() {
  return randomBytes(24).toString("hex");
}

export function hashContributorToken(token: string) {
  const secret = requireSecret("CONTRIBUTOR_TOKEN_SECRET");
  return hmac(secret, token);
}

export function verifyContributorToken(token: string, hash: string) {
  return safeEqual(hashContributorToken(token), hash);
}

export function generateRoomAccessToken() {
  return randomBytes(24).toString("hex");
}

function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function requireSecret(name: string) {
  const val = process.env[name];
  if (!val) {
    throw new Error(`${name} is not set. Add it to your .env.local file.`);
  }
  return val;
}
