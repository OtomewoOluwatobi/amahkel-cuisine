import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSetting } from "./settings";
import { SESSION_COOKIE, verifySessionValue, signSessionValue } from "./session";

const SESSION_HOURS = 12;

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16);
}

const sha = (v: string) => crypto.createHash("sha256").update(v).digest();

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString("hex")}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

function verifyHash(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = crypto.scryptSync(password, Buffer.from(salt, "hex"), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

/** Checks the password saved from the settings page, falling back to ADMIN_PASSWORD. */
export async function checkPassword(input: string) {
  const stored = await getSetting("admin_password_hash");
  if (stored) return verifyHash(input, stored);
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  return crypto.timingSafeEqual(sha(input), sha(expected));
}

export async function startSession() {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  const value = await signSessionValue(exp, process.env.ADMIN_SESSION_SECRET!, await currentPasswordVersion());
  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isAdmin() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) return false;
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return verifySessionValue(value, secret, await currentPasswordVersion());
}

async function currentPasswordVersion() {
  const credential = await getSetting("admin_password_hash") || process.env.ADMIN_PASSWORD || "";
  return crypto.createHash("sha256").update(credential).digest("hex");
}

/** Call at the top of every admin page and server action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

// Simple in-memory login throttle: 8 attempts per 15 minutes per IP.
const attempts = new Map<string, { count: number; first: number }>();
export function loginThrottled(ip: string) {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || now - rec.first > 15 * 60_000) {
    attempts.set(ip, { count: 1, first: now });
    return false;
  }
  rec.count++;
  return rec.count > 8;
}
export function clearThrottle(ip: string) {
  attempts.delete(ip);
}
