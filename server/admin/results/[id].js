import { requireSession } from "../../_lib/auth.js";
import { ensureSchema, getDb } from "../../_lib/db.js";
import { assertSameOrigin, cleanText, handleApiError, methodNotAllowed, readJson, safeImageUrl, sendJson } from "../../_lib/http.js";
import { deleteImage } from "../../_lib/storage.js";
import { mapResult } from "../results.js";

export default async function handler(req, res) {
  try {
    const session = await requireSession(req, res);
    if (!session) return;
    await ensureSchema();
    const sql = getDb();
    const id = String(req.query.id || "");
    const existing = await sql`SELECT * FROM before_after_results WHERE id = ${id} LIMIT 1`;
    if (!existing[0]) return sendJson(res, 404, { error: "Resultado no encontrado." });
    if (req.method === "GET") return sendJson(res, 200, { result: mapResult(existing[0]) });
    assertSameOrigin(req);
    if (req.method === "PATCH") {
      const body = await readJson(req);
      const beforeUrl = safeImageUrl(body.beforeUrl) || existing[0].before_url;
      const afterUrl = safeImageUrl(body.afterUrl) || existing[0].after_url;
      const rows = await sql`
        UPDATE before_after_results SET
          before_url = ${beforeUrl}, after_url = ${afterUrl},
          treatment = ${cleanText(body.treatment, 120) || null},
          title = ${cleanText(body.title, 160) || null},
          description = ${cleanText(body.description, 1000) || null},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      if (beforeUrl !== existing[0].before_url) await deleteImage(existing[0].before_url).catch(() => {});
      if (afterUrl !== existing[0].after_url) await deleteImage(existing[0].after_url).catch(() => {});
      return sendJson(res, 200, { result: mapResult(rows[0]) });
    }
    if (req.method === "DELETE") {
      await sql`DELETE FROM before_after_results WHERE id = ${id}`;
      await Promise.allSettled([deleteImage(existing[0].before_url), deleteImage(existing[0].after_url)]);
      return sendJson(res, 200, { ok: true });
    }
    return methodNotAllowed(res, ["GET", "PATCH", "DELETE"]);
  } catch (error) {
    handleApiError(res, error);
  }
}
