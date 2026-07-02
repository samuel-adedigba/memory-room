import "./setupEnv";
import { describe, it, expect } from "vitest";
import {
  generateOwnerToken,
  hashOwnerToken,
  verifyOwnerToken,
  generateContributorToken,
  hashContributorToken,
  verifyContributorToken,
} from "@/lib/tokens";

describe("owner permission verification", () => {
  it("verifies the correct owner token", () => {
    const token = generateOwnerToken();
    const hash = hashOwnerToken(token);
    expect(verifyOwnerToken(token, hash)).toBe(true);
  });

  it("rejects a forged or unrelated owner token", () => {
    const hash = hashOwnerToken(generateOwnerToken());
    const forged = generateOwnerToken();
    expect(verifyOwnerToken(forged, hash)).toBe(false);
  });

  it("rejects an empty token", () => {
    const hash = hashOwnerToken(generateOwnerToken());
    expect(verifyOwnerToken("", hash)).toBe(false);
  });
});

describe("contributor permission verification", () => {
  it("verifies the contributor who created the content", () => {
    const token = generateContributorToken();
    const hash = hashContributorToken(token);
    expect(verifyContributorToken(token, hash)).toBe(true);
  });

  it("rejects a different visitor's contributor token", () => {
    const ownerOfContent = hashContributorToken(generateContributorToken());
    const someoneElse = generateContributorToken();
    expect(verifyContributorToken(someoneElse, ownerOfContent)).toBe(false);
  });
});
