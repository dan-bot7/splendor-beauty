import postgres from "postgres";
import { getEnv } from "./env.js";

let client;
let schemaPromise;

export function getDb() {
  if (!client) {
    client = postgres(getEnv("DATABASE_URL"), {
      max: 1,
      prepare: false,
      idle_timeout: 20,
      connect_timeout: 10,
      ssl: "require"
    });
  }
  return client;
}

export function ensureSchema() {
  if (!schemaPromise) schemaPromise = createSchema().catch((error) => {
    schemaPromise = undefined;
    throw error;
  });
  return schemaPromise;
}

async function createSchema() {
  const sql = getDb();
  await sql`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      session_version INTEGER NOT NULL DEFAULT 1,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price TEXT,
      category TEXT,
      image_url TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      published_at TIMESTAMPTZ
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS before_after_results (
      id TEXT PRIMARY KEY,
      before_url TEXT NOT NULL,
      after_url TEXT NOT NULL,
      treatment TEXT,
      title TEXT,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      published_at TIMESTAMPTZ
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS products_status_idx ON products (status, published_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS results_status_idx ON before_after_results (status, published_at DESC)`;
}

export async function closeDb() {
  if (client) await client.end({ timeout: 5 });
  client = undefined;
  schemaPromise = undefined;
}
