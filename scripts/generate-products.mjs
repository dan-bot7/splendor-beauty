import { readdir, mkdir, writeFile } from "node:fs/promises";
import { extname, basename, join } from "node:path";

const sourceDir = join(process.cwd(), "public", "images", "productos");
const outputDir = join(process.cwd(), "js");
const allowed = new Set([".avif", ".webp", ".jpg", ".jpeg", ".png"]);

function productName(filename) {
  return basename(filename, extname(filename))
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase("es-MX"));
}

await mkdir(sourceDir, { recursive: true });
await mkdir(outputDir, { recursive: true });
const files = (await readdir(sourceDir, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && allowed.has(extname(entry.name).toLowerCase()))
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b, "es"));
const products = files.map((file, index) => {
  const slug = basename(file, extname(file)).toLowerCase().replace(/[_\s]+/g, "-").replace(/[^a-z0-9áéíóúüñ-]/gi, "");
  return { id: `product-${index + 1}-${slug}`, slug, name: productName(file), image: `public/images/productos/${file}` };
});
await writeFile(join(outputDir, "products-data.js"), `window.SPLENDOR_PRODUCTS = ${JSON.stringify(products, null, 2)};\n`, "utf8");
console.log(`Catálogo generado: ${products.length} producto(s).`);
