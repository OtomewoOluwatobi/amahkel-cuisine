import { getDb } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(file)) return new Response("Not found", { status: 404 });
  try {
    const sql = await getDb();
    const [row] = await sql<{ mime: string; data: Buffer }[]>`SELECT mime, data FROM uploads WHERE name = ${file}`;
    if (!row) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(row.data), {
      headers: { "Content-Type": row.mime, "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
