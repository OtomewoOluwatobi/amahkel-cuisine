// Edge/Node-safe session signing (Web Crypto) shared by proxy.ts and server code.
export const SESSION_COOKIE = "amahkel_admin";

async function hmac(data: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function signSessionValue(exp: number, secret: string, passwordVersion = "") {
  return `${exp}.${passwordVersion}.${await hmac(`admin:${exp}:${passwordVersion}`, secret)}`;
}

export async function verifySessionValue(value: string | undefined, secret: string, passwordVersion?: string) {
  if (!value) return false;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  const [expStr, sessionPasswordVersion, sig] = parts;
  const exp = Number(expStr);
  if (!exp || sessionPasswordVersion === undefined || !sig || exp < Date.now()) return false;
  if (passwordVersion !== undefined && sessionPasswordVersion !== passwordVersion) return false;
  const expected = await hmac(`admin:${exp}:${sessionPasswordVersion}`, secret);
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
