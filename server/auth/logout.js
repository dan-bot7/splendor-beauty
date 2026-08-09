import { clearSessionCookie } from "../_lib/auth.js";
import { assertSameOrigin, handleApiError, methodNotAllowed, noStore, sendJson } from "../_lib/http.js";

export default function handler(req, res) {
  noStore(res);
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);
  try {
    assertSameOrigin(req);
    res.setHeader("Set-Cookie", clearSessionCookie());
    sendJson(res, 200, { ok: true });
  } catch (error) {
    handleApiError(res, error);
  }
}
