import { ensureSchema, getDb } from "../_lib/db.js";
import { handleApiError, methodNotAllowed, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);
  try {
    await ensureSchema();
    const sql = getDb();
    const products = await sql`
      SELECT id, name, description, price, category, image_url
      FROM products WHERE status = 'PUBLISHED'
      ORDER BY published_at DESC, created_at DESC
    `;
    sendJson(res, 200, { products: products.map((product) => ({ id: product.id, name: product.name, description: product.description, price: product.price, category: product.category, image: product.image_url })) }, { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60" });
  } catch (error) {
    handleApiError(res, error);
  }
}
