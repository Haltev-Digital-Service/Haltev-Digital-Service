import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Kunci sederhana untuk demo tanpa database: satu kata sandi admin yang diperiksa di server.
// Cookie hanya berisi waktu kedaluwarsa dan tanda tangannya, bukan kata sandi.

export const UNLOCK_COOKIE = "meta-ads-unlock";
export const UNLOCK_SECONDS = 12 * 60 * 60;
const MIN_LENGTH = 12;

/** Kata sandi pendek dianggap belum diisi, karena percobaan login tidak dibatasi. */
export function adminPassword() {
  const password = process.env.META_ADMIN_PASSWORD ?? "";
  return password.length >= MIN_LENGTH ? password : null;
}

const digest = (value: string) => createHash("sha256").update(value).digest();
const equal = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const sign = (password: string, expires: number) =>
  createHmac("sha256", password).update(`meta-ads:${expires}`).digest("base64url");

export const passwordMatches = (input: string, password: string) => equal(input, password);

export function createUnlockToken(password: string, now = Date.now()) {
  const expires = now + UNLOCK_SECONDS * 1000;
  return `${expires}.${sign(password, expires)}`;
}

export function isUnlockToken(token: string | undefined, password: string, now = Date.now()) {
  const [expires, signature] = (token ?? "").split(".");
  return Boolean(signature) && Number(expires) > now && equal(signature, sign(password, Number(expires)));
}
