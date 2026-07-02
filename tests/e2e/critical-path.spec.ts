import { test, expect } from "@playwright/test";

/**
 * These tests exercise the critical path end-to-end against a running dev
 * server (`pnpm dev`) backed by a real MongoDB Atlas + Cloudinary test
 * environment. Run with `pnpm test:e2e` after configuring `.env.local`.
 *
 * They are intentionally scoped to the six flows called out in
 * docs/TESTING.md rather than full UI coverage.
 */

test.describe("Memory Room critical path", () => {
  test("create a room and receive a room code + QR code", async ({ page }) => {
    await page.goto("/create");

    await page.getByLabel("Room title").fill("Playwright Test Room");
    await page.getByPlaceholder("Name 1").fill("Alex");
    await page.getByPlaceholder("Name 2").fill("Sam");

    await page.getByRole("button", { name: "Create Memory Room" }).click();

    await expect(page).toHaveURL(/\/r\/.+\/share\?created=1/);
    await expect(page.getByText(/Your room is ready/i)).toBeVisible();
    // Room code is rendered in a monospace element once, right after creation.
    await expect(page.locator("text=/[A-Z]+-[A-Z0-9]{4}-[A-Z0-9]{2}/")).toBeVisible();
  });

  test("enter a room using its code from a fresh browser context", async ({ browser }) => {
    // Step 1: create a room in one context and capture its code + slug.
    const creatorContext = await browser.newContext();
    const creatorPage = await creatorContext.newPage();
    await creatorPage.goto("/create");
    await creatorPage.getByLabel("Room title").fill("Cross-Context Room");
    await creatorPage.getByPlaceholder("Name 1").fill("Alex");
    await creatorPage.getByPlaceholder("Name 2").fill("Sam");
    await creatorPage.getByRole("button", { name: "Create Memory Room" }).click();
    await creatorPage.waitForURL(/\/r\/.+\/share/);
    const shareUrl = creatorPage.url();
    const shareSlug = new URL(shareUrl).pathname.split("/")[2];
    const codeText = await creatorPage.locator("text=/[A-Z]+-[A-Z0-9]{4}-[A-Z0-9]{2}/").first().textContent();
    await creatorContext.close();

    // Step 2: a different browser context (no cookies) opens the room link.
    const visitorContext = await browser.newContext();
    const visitorPage = await visitorContext.newPage();
    await visitorPage.goto(`/r/${shareSlug}`);
    await expect(visitorPage.getByText(/Enter the room code/i)).toBeVisible();
    await visitorPage.getByPlaceholder("BLOOM-7K9P-X4").fill(codeText || "");
    await visitorPage.getByRole("button", { name: "Open Memory Room" }).click();

    await expect(visitorPage.getByText("Cross-Context Room")).toBeVisible();
    await visitorContext.close();
  });

  test("add a letter to a room", async ({ page }) => {
    await page.goto("/create");
    await page.getByLabel("Room title").fill("Letter Test Room");
    await page.getByPlaceholder("Name 1").fill("Alex");
    await page.getByPlaceholder("Name 2").fill("Sam");
    await page.getByRole("button", { name: "Create Memory Room" }).click();
    await page.waitForURL(/\/r\/.+\/share/);
    await page.getByRole("button", { name: "Open Room" }).click();

    await page.getByRole("link", { name: "Write a Letter" }).click();
    await page.getByRole("button", { name: "Write a Letter" }).click();
    await page.getByPlaceholder("Letter title").fill("Thank you");
    await page.getByPlaceholder("To (recipient)").fill("Sam");
    await page.getByPlaceholder("From (your name)").fill("Alex");
    await page.getByPlaceholder(/Write something/i).fill("Thanks for everything this year.");
    await page.getByRole("button", { name: "Save letter" }).click();

    await expect(page.getByText("Thank you")).toBeVisible();
  });

  test("a visitor without owner cookies cannot open room settings", async ({ browser }) => {
    const creatorContext = await browser.newContext();
    const creatorPage = await creatorContext.newPage();
    await creatorPage.goto("/create");
    await creatorPage.getByLabel("Room title").fill("Permission Test Room");
    await creatorPage.getByPlaceholder("Name 1").fill("Alex");
    await creatorPage.getByPlaceholder("Name 2").fill("Sam");
    await creatorPage.getByRole("button", { name: "Create Memory Room" }).click();
    await creatorPage.waitForURL(/\/r\/.+\/share/);
    const shareSlug = new URL(creatorPage.url()).pathname.split("/")[2];
    const codeText = await creatorPage.locator("text=/[A-Z]+-[A-Z0-9]{4}-[A-Z0-9]{2}/").first().textContent();
    await creatorContext.close();

    const visitorContext = await browser.newContext();
    const visitorPage = await visitorContext.newPage();
    await visitorPage.goto(`/r/${shareSlug}`);
    await visitorPage.getByPlaceholder("BLOOM-7K9P-X4").fill(codeText || "");
    await visitorPage.getByRole("button", { name: "Open Memory Room" }).click();

    await visitorPage.goto(`/r/${shareSlug}/settings`);
    await expect(visitorPage.getByText(/Owner access needed/i)).toBeVisible();
    await visitorContext.close();
  });
});
