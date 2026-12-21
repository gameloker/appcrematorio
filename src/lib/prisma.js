import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

export function isDatabaseConfigured() {
  const url = process.env.DATABASE_URL;
  return Boolean(
    url &&
      url.startsWith("postgres") &&
      !url.includes("TU_PROJECT_REF") &&
      !url.includes("TU_PASSWORD")
  );
}

export function getPrisma() {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "DATABASE_URL no está configurada. Crea el archivo .env con la URL de PostgreSQL de Supabase."
    );
  }

  if (!globalForPrisma.__pmPrisma) {
    const connectionString = process.env.DATABASE_URL;
    const pool = new pg.Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: connectionString.includes("supabase")
        ? { rejectUnauthorized: false }
        : undefined,
    });
    const adapter = new PrismaPg(pool);
    globalForPrisma.__pmPrisma = new PrismaClient({ adapter });
    globalForPrisma.__pmPgPool = pool;
  }

  return globalForPrisma.__pmPrisma;
}
