import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

/**
 * Safe Drizzle migration runner targeting the unpooled/direct Neon URL.
 * Run with: node src/db/migrate.ts  (or npm run db:migrate)
 */
async function runMigrations() {
  config({ path: ".env.local" });

  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url || url.trim().length === 0) {
    console.error("Migration aborted: DATABASE_URL_UNPOOLED / DATABASE_URL is not set.");
    process.exit(1);
  }

  const sql = neon(url);
  const db = drizzle(sql);

  console.log("Applying Drizzle migrations from ./drizzle ...");
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("Migrations applied successfully.");
}

runMigrations().catch((err) => {
  console.error("Migration failed:", err instanceof Error ? err.message : "Unknown error");
  process.exit(1);
});
