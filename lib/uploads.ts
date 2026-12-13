import "server-only";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export const UPLOAD_DIR = path.resolve(/*turbopackIgnore: true*/ path.dirname(process.env.DATABASE_PATH || "./data/amahkel.db"), "uploads");
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
const MAX = 4 * 1024 * 1024;

/** Save an uploaded dish photo and return its public URL. */
export async function saveImage(file: File): Promise<string> {
  const ext = TYPES[file.type];
  if (!ext) throw new Error("Photo must be a JPG, PNG or WebP image.");
  if (file.size > MAX) throw new Error("Photo must be under 4 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  // Check magic bytes so a renamed file can't slip through
  const sig = buf.subarray(0, 12);
  const ok =
    (ext === "jpg" && sig[0] === 0xff && sig[1] === 0xd8) ||
    (ext === "png" && sig.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) ||
    (ext === "webp" && sig.subarray(0, 4).toString() === "RIFF" && sig.subarray(8, 12).toString() === "WEBP");
  if (!ok) throw new Error("That file doesn't look like a valid image.");
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomUUID()}.${ext}`;
  await fs.writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), buf);
  return `/api/uploads/${name}`;
}

export async function deleteImage(url: string | null) {
  if (!url?.startsWith("/api/uploads/")) return;
  const name = path.basename(url);
  await fs.unlink(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name)).catch(() => {});
}
