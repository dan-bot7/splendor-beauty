import { ensureSchema, closeDb } from "../api/_lib/db.js";

try {
  await ensureSchema();
  process.stdout.write("Esquema de base de datos actualizado.\n");
} finally {
  await closeDb();
}
