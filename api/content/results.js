import { ensureSchema, getDb } from "../_lib/db.js";
import { handleApiError, methodNotAllowed, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);
  try {
    await ensureSchema();
    const sql = getDb();
    const results = await sql`
      SELECT id, before_url, after_url, treatment, title, description
      FROM before_after_results WHERE status = 'PUBLISHED'
      ORDER BY published_at DESC, created_at DESC
    `;
    sendJson(res, 200, { results: results.map((result) => ({ id: result.id, beforeUrl: result.before_url, afterUrl: result.after_url, treatment: result.treatment, title: result.title, description: result.description })) }, { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60" });
  } catch (error) {
    handleApiError(res, error);
  }
}
