import { cookies } from "next/headers";

const OWNER_COOKIE_PREFIX = "mr_owner_"; // + shareSlug
const ACCESS_COOKIE_PREFIX = "mr_access_"; // + shareSlug

const THIRTY_DAYS = 60 * 60 * 24 * 30;

export function ownerCookieName(shareSlug: string) {
  return `${OWNER_COOKIE_PREFIX}${shareSlug}`;
}

export function accessCookieName(shareSlug: string) {
  return `${ACCESS_COOKIE_PREFIX}${shareSlug}`;
}

export function setOwnerCookie(shareSlug: string, ownerToken: string) {
  cookies().set(ownerCookieName(shareSlug), ownerToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

export function setAccessCookie(shareSlug: string, accessToken: string) {
  cookies().set(accessCookieName(shareSlug), accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

export function getOwnerToken(shareSlug: string) {
  return cookies().get(ownerCookieName(shareSlug))?.value ?? null;
}

export function getAccessToken(shareSlug: string) {
  return cookies().get(accessCookieName(shareSlug))?.value ?? null;
}

export function clearRoomCookies(shareSlug: string) {
  cookies().delete(ownerCookieName(shareSlug));
  cookies().delete(accessCookieName(shareSlug));
}
