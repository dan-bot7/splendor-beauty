import { readSession, redirectToLogin } from "../_lib/auth.js";
import { renderAdminPage } from "../_lib/admin-page.js";

const protectedViews = new Set(["dashboard", "productos", "resultados", "configuracion"]);

export default async function handler(req, res) {
  const requested = String(req.query.view || "login").toLowerCase();
  const view = protectedViews.has(requested) ? requested : "login";
  let session = null;
  try { session = await readSession(req); } catch { session = null; }
  if (view !== "login" && !session) return redirectToLogin(res, `/admin/${view}`);
  if (view === "login" && session) {
    res.statusCode = 302;
    res.setHeader("Location", "/admin/dashboard");
    res.setHeader("Cache-Control", "no-store");
    return res.end();
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' data: https:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  res.end(renderAdminPage(view));
}
