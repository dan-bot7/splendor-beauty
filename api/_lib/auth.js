import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { ensureSchema, getDb } from "./db.js";
import { getEnv, isProduction } from "./env.js";
import { noStore, parseCookies, sendJson } from "./http.js";

export const SESSION_COOKIE = "sb_admin_session";
export const SESSION_TTL_SECONDS = 10 * 60 * 60;

function equalText(left, right) {
  const leftHash = crypto.createHash("sha256").update(String(left)).digest();
  const rightHash = crypto.createHash("sha256").update(String(right)).digest();
  return crypto.timingSafeEqual(leftHash, rightHash);
}

export async function getAdminCredentials() {
  await ensureSchema();
  const sql = getDb();
  const users = await sql`SELECT id, username, password_hash, session_version FROM admin_users ORDER BY created_at ASC LIMIT 1`;
  if (users[0]) {
    return {
      id: users[0].id,
      username: users[0].username,
      passwordHash: users[0].password_hash,
      sessionVersion: users[0].session_version,
      source: "database"
    };
  }
  return {
    id: null,
    username: getEnv("ADMIN_USERNAME"),
    passwordHash: getEnv("ADMIN_PASSWORD_HASH"),
    sessionVersion: 0,
    source: "environment"
  };
}

export async function verifyCredentials(username, password) {
  const credentials = await getAdminCredentials();
  const valid = await credentialsMatch(username, password, credentials);
  return { valid, credentials };
}

export async function credentialsMatch(username, password, credentials) {
  const passwordMatches = await bcrypt.compare(String(password || ""), credentials.passwordHash);
  const usernameMatches = equalText(username || "", credentials.username);
  return usernameMatches && passwordMatches;
}

export function createSessionToken({ username, sessionVersion }) {
  const payload = Buffer.from(JSON.stringify({
    username,
    version: sessionVersion,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  })).toString("base64url");
  const signature = crypto.createHmac("sha256", getEnv("SESSION_SECRET")).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(token) {
  if (!token || !token.includes(".")) return null;
  const [payload, signature] = token.split(".");
  const expected = crypto.createHmac("sha256", getEnv("SESSION_SECRET")).update(payload).digest();
  let received;
  try { received = Buffer.from(signature, "base64url"); } catch { return null; }
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!session.username || !Number.isInteger(session.version) || session.exp <= Math.floor(Date.now() / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}

export function sessionCookie(token) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${SESSION_TTL_SECONDS}`
  ];
  if (isProduction()) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie() {
  const parts = [`${SESSION_COOKIE}=`, "HttpOnly", "SameSite=Lax", "Path=/", "Max-Age=0"];
  if (isProduction()) parts.push("Secure");
  return parts.join("; ");
}

export async function readSession(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  const session = verifySessionToken(token);
  if (!session) return null;
  const credentials = await getAdminCredentials();
  if (!equalText(session.username, credentials.username) || session.version !== credentials.sessionVersion) return null;
  return session;
}

export async function requireSession(req, res) {
  noStore(res);
  const session = await readSession(req);
  if (!session) {
    sendJson(res, 401, { error: "Sesión requerida." });
    return null;
  }
  return session;
}

export async function updatePassword(username, newPasswordHash) {
  await ensureSchema();
  const sql = getDb();
  const id = crypto.randomUUID();
  const rows = await sql`
    INSERT INTO admin_users (id, username, password_hash, session_version)
    VALUES (${id}, ${username}, ${newPasswordHash}, 1)
    ON CONFLICT (username) DO UPDATE SET
      password_hash = EXCLUDED.password_hash,
      session_version = admin_users.session_version + 1,
      updated_at = NOW()
    RETURNING session_version
  `;
  return rows[0].session_version;
}

export function redirectToLogin(res, nextPath = "/admin/dashboard") {
  res.statusCode = 302;
  res.setHeader("Location", `/admin?next=${encodeURIComponent(nextPath)}`);
  res.setHeader("Cache-Control", "no-store");
  res.end();
}
