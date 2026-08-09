import login from "../server/auth/login.js";
import logout from "../server/auth/logout.js";
import changePassword from "../server/admin/change-password.js";
import products from "../server/admin/products.js";
import product from "../server/admin/products/[id].js";
import publishProduct from "../server/admin/products/[id]/publish.js";
import results from "../server/admin/results.js";
import result from "../server/admin/results/[id].js";
import publishResult from "../server/admin/results/[id]/publish.js";
import session from "../server/admin/session.js";
import summary from "../server/admin/summary.js";
import upload from "../server/admin/upload.js";
import publicProducts from "../server/content/products.js";
import publicResults from "../server/content/results.js";
import adminPage from "../server/pages/admin.js";

const exactRoutes = new Map([
  ["auth/login", login],
  ["auth/logout", logout],
  ["admin/change-password", changePassword],
  ["admin/products", products],
  ["admin/results", results],
  ["admin/session", session],
  ["admin/summary", summary],
  ["admin/upload", upload],
  ["content/products", publicProducts],
  ["content/results", publicResults],
  ["pages/admin", adminPage]
]);

export default async function handler(req, res) {
  const route = normalizeRoute(req.query.route);
  const exactHandler = exactRoutes.get(route);
  if (exactHandler) return exactHandler(req, res);

  const productMatch = /^admin\/products\/([^/]+)(\/publish)?$/.exec(route);
  if (productMatch) {
    req.query.id = decodeURIComponent(productMatch[1]);
    return productMatch[2] ? publishProduct(req, res) : product(req, res);
  }

  const resultMatch = /^admin\/results\/([^/]+)(\/publish)?$/.exec(route);
  if (resultMatch) {
    req.query.id = decodeURIComponent(resultMatch[1]);
    return resultMatch[2] ? publishResult(req, res) : result(req, res);
  }

  res.statusCode = 404;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify({ error: "Ruta no encontrada." }));
}

function normalizeRoute(route) {
  const segments = Array.isArray(route) ? route : String(route || "").split("/");
  return segments.filter(Boolean).join("/");
}
