import { requireSession } from "../../../_lib/auth.js";
import { ensureSchema, getDb } from "../../../_lib/db.js";
import { assertSameOrigin, handleApiError, methodNotAllowed, readJson, sendJson } from "../../../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);
  try {
    assertSameOrigin(req);
    const session = await requireSession(req, res);
    if (!session) return;
    await ensureSchema();
    const sql = getDb();
    const body = await readJson(req, 20_000);
    const status = body.published ? "PUBLISHED" : "DRAFT";
    const rows = await sql`
      UPDATE products SET status = ${status}, published_at = ${body.published ? new Date() : null}, updated_at = NOW()
      WHERE id = ${String(req.query.id || "")} AND image_url IS NOT NULL
      RETURNING id
    `;
    if (!rows[0]) return sendJson(res, 404, { error: "Producto no encontrado o incompleto." });
    sendJson(res, 200, { ok: true, status });
  } catch (error) {
    handleApiError(res, error);
  }
}
