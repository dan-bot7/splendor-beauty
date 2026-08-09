import { requireSession } from "../_lib/auth.js";
import { ensureSchema, getDb } from "../_lib/db.js";
import { handleApiError, methodNotAllowed, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);
  try {
    const session = await requireSession(req, res);
    if (!session) return;
    await ensureSchema();
    const sql = getDb();
    const [counts] = await sql`
      SELECT
        (SELECT COUNT(*)::int FROM products) AS products,
        (SELECT COUNT(*)::int FROM products WHERE status = 'PUBLISHED') AS published_products,
        (SELECT COUNT(*)::int FROM before_after_results) AS results,
        (SELECT COUNT(*)::int FROM before_after_results WHERE status = 'PUBLISHED') AS published_results
    `;
    sendJson(res, 200, counts);
  } catch (error) {
    handleApiError(res, error);
  }
}
