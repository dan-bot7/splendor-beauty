import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
let errors = 0;
const fail = (message) => { console.error(message); errors += 1; };

const gitignore = await readFile(join(root, ".gitignore"), "utf8");
for (const pattern of [".env", ".env.local", ".env.production", ".env.*.local"]) {
  if (!gitignore.split(/\r?\n/).includes(pattern)) fail(`.gitignore: falta ${pattern}`);
}

const envExample = await readFile(join(root, ".env.example"), "utf8");
for (const name of ["ADMIN_USERNAME", "ADMIN_PASSWORD_HASH", "SESSION_SECRET", "DATABASE_URL", "STORAGE_TOKEN"]) {
  if (!new RegExp(`^${name}=$`, "m").test(envExample)) fail(`.env.example: ${name} debe existir y permanecer vacío`);
}

const sitemap = await readFile(join(root, "sitemap.xml"), "utf8");
if (/\/admin/i.test(sitemap)) fail("sitemap.xml: el panel administrativo no debe indexarse");

const adminTemplate = await readFile(join(root, "server", "_lib", "admin-page.js"), "utf8");
if (!/noindex,nofollow,noarchive/.test(adminTemplate)) fail("Panel administrativo: falta noindex");

const browserFiles = [
  ...(await readdir(root)).filter((file) => file.endsWith(".html")).map((file) => join(root, file)),
  join(root, "js", "main.js"),
  join(root, "js", "admin.js"),
  join(root, "css", "styles.css"),
  join(root, "css", "admin.css")
];
const secretNames = /ADMIN_PASSWORD_HASH|SESSION_SECRET|DATABASE_URL|STORAGE_TOKEN/;
for (const file of browserFiles) {
  const contents = await readFile(file, "utf8");
  if (secretNames.test(contents)) fail(`${file}: referencia sensible expuesta al frontend`);
}

if (errors) process.exit(1);
console.log("Validación de seguridad correcta: entorno, noindex, sitemap y frontend sin secretos.");
