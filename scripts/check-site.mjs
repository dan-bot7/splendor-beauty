import { readFile, readdir, access } from "node:fs/promises";
import { dirname, join } from "node:path";

const root = process.cwd();
const htmlFiles = (await readdir(root)).filter((file) => file.endsWith(".html"));
let errors = 0;
for (const file of htmlFiles) {
  const html = await readFile(join(root, file), "utf8");
  const h1 = (html.match(/<h1\b/gi) || []).length;
  if (h1 !== 1) { console.error(`${file}: se esperaban 1 H1, se encontraron ${h1}`); errors++; }
  if (!/<meta name="description"/i.test(html) && file !== "404.html") { console.error(`${file}: falta meta description`); errors++; }
  if (!/<link rel="canonical" href="https:\/\/splendor-beauty\.com\//i.test(html) && file !== "404.html") { console.error(`${file}: falta canonical del dominio principal`); errors++; }
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(match[1]); } catch { console.error(`${file}: JSON-LD inválido`); errors++; }
  }
  for (const match of html.matchAll(/(?:href|src)="([^"#?]+)(?:[?#][^"]*)?"/gi)) {
    const target = match[1];
    if (/^(?:https?:|mailto:|tel:|data:)/i.test(target) || target === "") continue;
    try { await access(join(root, dirname(file), target)); } catch { console.error(`${file}: recurso local inexistente ${target}`); errors++; }
  }
}
if (errors) process.exit(1);
console.log(`Validación correcta: ${htmlFiles.length} páginas, enlaces locales y jerarquía H1.`);
