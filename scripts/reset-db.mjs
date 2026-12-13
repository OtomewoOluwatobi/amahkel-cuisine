// Deletes the SQLite database so it is re-created and re-seeded from lib/seed-data.ts on next start.
import fs from "node:fs";
import path from "node:path";
const file = path.resolve(process.env.DATABASE_PATH || "./data/amahkel.db");
for (const f of [file, `${file}-wal`, `${file}-shm`]) if (fs.existsSync(f)) fs.rmSync(f);
console.log(`Removed ${file}. It will be re-seeded with the menu on next start.`);
