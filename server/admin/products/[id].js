import { requireSession } from "../../_lib/auth.js";
import { ensureSchema, getDb } from "../../_lib/db.js";
import { assertSameOrigin, cleanText, handleApiError, methodNotAllowed, readJson, safeImageUrl, sendJson } from "../../_lib/http.js";
import { deleteImage } from "../../_lib/storage.js";
import { mapProduct } from "../products.js";

export default async function handler(req, res) {
  try {
    const session = await requireSession(req, res);
    if (!session) return;
    await ensureSchema();
    const sql = getDb();
    const id = String(req.query.id || "");
    const existing = await sql`SELECT * FROM products WHERE id = ${id} LIMIT 1`;
    if (!existing[0]) return sendJson(res, 404, { error: "Producto no encontrado." });
    if (req.method === "GET") return sendJson(res, 200, { product: mapProduct(existing[0]) });
    assertSameOrigin(req);
    if (req.method === "PATCH") {
      const body = await readJson(req);
      const imageUrl = safeImageUrl(body.imageUrl) || existing[0].image_url;
      const rows = await sql`
        UPDATE products SET
          name = ${cleanText(body.name, 120, { required: true })},
          description = ${cleanText(body.description, 1000) || null},
          price = ${cleanText(body.price, 80) || null},
          category = ${cleanText(body.category, 80) || null},
          image_url = ${imageUrl},
          updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      if (imageUrl !== existing[0].image_url) await deleteImage(existing[0].image_url).catch(() => {});
      return sendJson(res, 200, { product: mapProduct(rows[0]) });
    }
    if (req.method === "DELETE") {
      await sql`DELETE FROM products WHERE id = ${id}`;
      await deleteImage(existing[0].image_url).catch(() => {});
      return sendJson(res, 200, { ok: true });
    }
    return methodNotAllowed(res, ["GET", "PATCH", "DELETE"]);
  } catch (error) {
    handleApiError(res, error);
  }
}
