import test from "node:test";
import assert from "node:assert/strict";
import { renderAdminPage } from "../server/_lib/admin-page.js";

test("todas las páginas administrativas incluyen noindex", () => {
  for (const view of ["login", "dashboard", "productos", "resultados", "configuracion"]) {
    assert.match(renderAdminPage(view), /noindex,nofollow,noarchive/);
  }
});

test("el login solo solicita usuario y contraseña", () => {
  const html = renderAdminPage("login");
  assert.match(html, /name="username"/);
  assert.match(html, /name="password"/);
  assert.doesNotMatch(html, /ADMIN_USERNAME|ADMIN_PASSWORD_HASH|SESSION_SECRET/);
});

test("dashboard contiene las tres áreas administrativas", () => {
  const html = renderAdminPage("dashboard");
  assert.match(html, />Productos</);
  assert.match(html, />Antes y Después</);
  assert.match(html, />Configuración</);
});
