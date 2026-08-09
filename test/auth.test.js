import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import { clearSessionCookie, createSessionToken, credentialsMatch, requireSession, sessionCookie, SESSION_TTL_SECONDS, verifySessionToken } from "../server/_lib/auth.js";

test("bcrypt valida la contraseña correcta y rechaza una incorrecta", async () => {
  const hash = await bcrypt.hash("example-password", 10);
  assert.equal(await bcrypt.compare("example-password", hash), true);
  assert.equal(await bcrypt.compare("wrong-password", hash), false);
});

test("credenciales rechazan usuario o contraseña incorrectos", async () => {
  const credentials = { username: "environment-user", passwordHash: await bcrypt.hash("example-password", 10) };
  assert.equal(await credentialsMatch("environment-user", "example-password", credentials), true);
  assert.equal(await credentialsMatch("different-user", "example-password", credentials), false);
  assert.equal(await credentialsMatch("environment-user", "wrong-password", credentials), false);
});

test("la sesión firmada conserva usuario, versión y expiración", () => {
  process.env.SESSION_SECRET = "test-only-session-secret-with-more-than-32-characters";
  const token = createSessionToken({ username: "example-user", sessionVersion: 3 });
  const session = verifySessionToken(token);
  assert.equal(session.username, "example-user");
  assert.equal(session.version, 3);
  assert.ok(session.exp > Math.floor(Date.now() / 1000));
  assert.equal(verifySessionToken(`${token}changed`), null);
});

test("cookie de sesión usa HttpOnly, SameSite, Path y expiración", () => {
  process.env.NODE_ENV = "test";
  const cookie = sessionCookie("signed-token");
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Path=\//);
  assert.match(cookie, new RegExp(`Max-Age=${SESSION_TTL_SECONDS}`));
  assert.match(clearSessionCookie(), /Max-Age=0/);
});

test("cookie usa Secure en producción", () => {
  process.env.NODE_ENV = "production";
  assert.match(sessionCookie("signed-token"), /Secure/);
  delete process.env.NODE_ENV;
});

test("una sesión expirada se rechaza", () => {
  process.env.SESSION_SECRET = "test-only-session-secret-with-more-than-32-characters";
  const realNow = Date.now;
  Date.now = () => 1_000_000;
  const token = createSessionToken({ username: "example-user", sessionVersion: 1 });
  Date.now = () => 1_000_000 + (SESSION_TTL_SECONDS + 1) * 1000;
  assert.equal(verifySessionToken(token), null);
  Date.now = realNow;
});

test("endpoint administrativo rechaza una solicitud sin cookie", async () => {
  const headers = new Map();
  const response = { statusCode: 0, setHeader: (key, value) => headers.set(key, value), end(value) { this.body = value; } };
  const session = await requireSession({ headers: {} }, response);
  assert.equal(session, null);
  assert.equal(response.statusCode, 401);
  assert.match(response.body, /Sesión requerida/);
});
