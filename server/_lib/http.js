export function sendJson(res, status, payload, headers = {}) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  Object.entries(headers).forEach(([key, value]) => res.setHeader(key, value));
  res.end(JSON.stringify(payload));
}

export function noStore(res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Pragma", "no-cache");
}

export function methodNotAllowed(res, allowed) {
  res.setHeader("Allow", allowed.join(", "));
  sendJson(res, 405, { error: "Método no permitido." });
}

export async function readJson(req, maxBytes = 5_000_000) {
  if (req.body && typeof req.body === "object") return req.body;
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > maxBytes) {
      const error = new Error("La solicitud excede el tamaño permitido.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("JSON inválido.");
    error.statusCode = 400;
    throw error;
  }
}

export function parseCookies(req) {
  const cookieHeader = req.headers.cookie || "";
  return Object.fromEntries(cookieHeader.split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
    const separator = part.indexOf("=");
    if (separator < 0) return [part, ""];
    return [part.slice(0, separator), decodeURIComponent(part.slice(separator + 1))];
  }));
}

export function assertSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return;
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!host || origin !== `${proto}://${host}`) {
    const error = new Error("Origen de solicitud no permitido.");
    error.statusCode = 403;
    throw error;
  }
}

export function cleanText(value, maxLength, { required = false } = {}) {
  const result = typeof value === "string" ? value.trim() : "";
  if (required && !result) {
    const error = new Error("Completa los campos requeridos.");
    error.statusCode = 400;
    throw error;
  }
  return result.slice(0, maxLength);
}

export function safeImageUrl(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export function handleApiError(res, error) {
  const status = error.statusCode || (error.code === "ENV_MISSING" ? 503 : 500);
  const message = status >= 500 ? "El servicio no está configurado o disponible temporalmente." : error.message;
  sendJson(res, status, { error: message });
}
