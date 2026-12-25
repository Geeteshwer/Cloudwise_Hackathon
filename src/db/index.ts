import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "@/db/schema";

let cachedDb: NeonHttpDatabase<typeof schema> | null = null;

/**
 * Returns a server-only Drizzle ORM client connected to Neon PostgreSQL
 * via the pooled DATABASE_URL environment variable.
 *
 * Lazily initialised so Next.js static builds never fail if env vars are
 * absent at compile time, and never leaks credentials to browser bundles.
 */
export function getDb(): NeonHttpDatabase<typeof schema> {
  if (typeof window !== "undefined") {
    throw new Error("Database access is strictly server-side only.");
  }

  if (cachedDb) {
    return cachedDb;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString || connectionString.trim().length === 0) {
    throw new Error(
      "Database is not configured. Please check DATABASE_URL in your server environment."
    );
  }

  const sql = neon(connectionString);
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}
