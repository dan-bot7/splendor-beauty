import crypto from "node:crypto";
import { del, put } from "@vercel/blob";
import { getEnv } from "./env.js";

const MIME_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif"
};
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

export async function uploadImage({ dataUrl, folder }) {
  const match = /^data:(image\/(?:jpeg|png|webp|avif));base64,([A-Za-z0-9+/=\r\n]+)$/.exec(dataUrl || "");
  if (!match) {
    const error = new Error("Formato de imagen no permitido.");
    error.statusCode = 400;
    throw error;
  }
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
    const error = new Error("La imagen debe pesar menos de 3 MB.");
    error.statusCode = 413;
    throw error;
  }
  const safeFolder = folder === "results" ? "results" : "products";
  const pathname = `splendor/${safeFolder}/${crypto.randomUUID()}.${MIME_EXTENSIONS[match[1]]}`;
  const blob = await put(pathname, bytes, {
    access: "public",
    addRandomSuffix: false,
    contentType: match[1],
    token: getEnv("STORAGE_TOKEN")
  });
  return { url: blob.url, pathname: blob.pathname };
}

export async function deleteImage(url) {
  if (!url) return;
  await del(url, { token: getEnv("STORAGE_TOKEN") });
}
