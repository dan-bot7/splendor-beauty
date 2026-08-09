import test from "node:test";
import assert from "node:assert/strict";
import { assertSameOrigin, cleanText, safeImageUrl } from "../server/_lib/http.js";

test("valida origen de mutaciones", () => {
  assert.doesNotThrow(() => assertSameOrigin({ headers: { origin: "https://example.com", host: "example.com", "x-forwarded-proto": "https" } }));
  assert.throws(() => assertSameOrigin({ headers: { origin: "https://evil.example", host: "example.com", "x-forwarded-proto": "https" } }), /Origen/);
});

test("normaliza texto y limita longitud", () => {
  assert.equal(cleanText("  producto  ", 20), "producto");
  assert.equal(cleanText("abcdefgh", 4), "abcd");
  assert.throws(() => cleanText("", 20, { required: true }));
});

test("solo acepta URLs HTTPS para imágenes", () => {
  assert.equal(safeImageUrl("http://example.com/a.jpg"), "");
  assert.equal(safeImageUrl("javascript:alert(1)"), "");
  assert.equal(safeImageUrl("https://example.com/a.jpg"), "https://example.com/a.jpg");
});
