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
      const products = await sql`SELECT id, name, description, price, category, image_url, status, created_at, updated_at, published_at FROM products ORDER BY created_at DESC`;
      return sendJson(res, 200, { products: products.map(mapProduct) });
    }
    if (req.method === "POST") {
      assertSameOrigin(req);
      const body = await readJson(req);
      const name = cleanText(body.name, 120, { required: true });
      const imageUrl = safeImageUrl(body.imageUrl);
      if (!imageUrl) return sendJson(res, 400, { error: "Sube una imagen válida." });
      const rows = await sql`
        INSERT INTO products (id, name, description, price, category, image_url, status)
        VALUES (${crypto.randomUUID()}, ${name}, ${cleanText(body.description, 1000) || null}, ${cleanText(body.price, 80) || null}, ${cleanText(body.category, 80) || null}, ${imageUrl}, 'DRAFT')
        RETURNING id, name, description, price, category, image_url, status, created_at, updated_at, published_at
      `;
      return sendJson(res, 201, { product: mapProduct(rows[0]) });
    }
    return methodNotAllowed(res, ["GET", "POST"]);
  } catch (error) {
    handleApiError(res, error);
  }
}

export function mapProduct(product) {
  return { id: product.id, name: product.name, description: product.description, price: product.price, category: product.category, imageUrl: product.image_url, status: product.status, createdAt: product.created_at, updatedAt: product.updated_at, publishedAt: product.published_at };
}
