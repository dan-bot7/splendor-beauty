import { createSessionToken, sessionCookie, verifyCredentials } from "../_lib/auth.js";
import { assertSameOrigin, handleApiError, methodNotAllowed, noStore, readJson, sendJson } from "../_lib/http.js";

const attempts = globalThis.__splendorLoginAttempts || new Map();
globalThis.__splendorLoginAttempts = attempts;

function clientKey(req) {
  return String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
}

function rateLimited(req) {
  const key = clientKey(req);
  const now = Date.now();
  const entry = attempts.get(key) || { count: 0, resetAt: now + 15 * 60_000 };
  if (entry.resetAt <= now) {
    entry.count = 0;
    entry.resetAt = now + 15 * 60_000;
  }
  entry.count += 1;
  attempts.set(key, entry);
  return entry.count > 8;
}

export default async function handler(req, res) {
  noStore(res);
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);
  try {
    assertSameOrigin(req);
    if (rateLimited(req)) return sendJson(res, 429, { error: "Demasiados intentos. Espera unos minutos." });
    const body = await readJson(req, 20_000);
    const { valid, credentials } = await verifyCredentials(body.username, body.password);
    if (!valid) return sendJson(res, 401, { error: "Usuario o contraseña incorrectos." });
    attempts.delete(clientKey(req));
    const token = createSessionToken({ username: credentials.username, sessionVersion: credentials.sessionVersion });
    res.setHeader("Set-Cookie", sessionCookie(token));
    sendJson(res, 200, { ok: true, redirect: "/admin/dashboard" });
  } catch (error) {
    handleApiError(res, error);
  }
}
