import { requireSession } from "../_lib/auth.js";
import { assertSameOrigin, handleApiError, methodNotAllowed, readJson, sendJson } from "../_lib/http.js";
import { uploadImage } from "../_lib/storage.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);
  try {
    assertSameOrigin(req);
    const session = await requireSession(req, res);
    if (!session) return;
    const body = await readJson(req, 5_800_000);
    const uploaded = await uploadImage({ dataUrl: body.dataUrl, folder: body.folder });
    sendJson(res, 201, uploaded);
  } catch (error) {
    handleApiError(res, error);
  }
}
