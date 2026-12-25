import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load .env.local for local CLI usage (never commit .env.local)
config({ path: ".env.local" });

const migrationUrl =
  process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: migrationUrl,
  },
  strict: true,
  verbose: true,
});
