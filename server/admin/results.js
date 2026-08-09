import crypto from "node:crypto";
import { requireSession } from "../_lib/auth.js";
import { ensureSchema, getDb } from "../_lib/db.js";
import { assertSameOrigin, cleanText, handleApiError, methodNotAllowed, readJson, safeImageUrl, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  try {
    const session = await requireSession(req, res);
    if (!session) return;
    await ensureSchema();
    const sql = getDb();
    if (req.method === "GET") {
      const results = await sql`SELECT * FROM before_after_results ORDER BY created_at DESC`;
      return sendJson(res, 200, { results: results.map(mapResult) });
    }
    if (req.method === "POST") {
      assertSameOrigin(req);
      const body = await readJson(req);
      const beforeUrl = safeImageUrl(body.beforeUrl);
      const afterUrl = safeImageUrl(body.afterUrl);
      if (!beforeUrl || !afterUrl) return sendJson(res, 400, { error: "Sube las imágenes Antes y Después." });
      const rows = await sql`
        INSERT INTO before_after_results (id, before_url, after_url, treatment, title, description, status)
        VALUES (${crypto.randomUUID()}, ${beforeUrl}, ${afterUrl}, ${cleanText(body.treatment, 120) || null}, ${cleanText(body.title, 160) || null}, ${cleanText(body.description, 1000) || null}, 'DRAFT')
        RETURNING *
      `;
      return sendJson(res, 201, { result: mapResult(rows[0]) });
    }
    return methodNotAllowed(res, ["GET", "POST"]);
  } catch (error) {
    handleApiError(res, error);
  }
}

export function mapResult(result) {
  return { id: result.id, beforeUrl: result.before_url, afterUrl: result.after_url, treatment: result.treatment, title: result.title, description: result.description, status: result.status, createdAt: result.created_at, updatedAt: result.updated_at, publishedAt: result.published_at };
}
