// Prepara o Neon: extensões + índice de busca fuzzy. Rode DEPOIS de `bun run db:push`.
import { config } from "dotenv";
config({ path: [".env.development.local", ".env"], quiet: true });
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error("Defina DATABASE_URL no .env");
const sql = neon(url);

await sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`;
await sql`CREATE EXTENSION IF NOT EXISTS unaccent`;
await sql`CREATE INDEX IF NOT EXISTS foods_name_trgm_idx ON foods USING gin (name gin_trgm_ops)`;
const [{ now }] = await sql`SELECT now()`;
console.log("OK, banco pronto:", now);
