import { requireSession } from "../_lib/auth.js";
import { handleApiError, methodNotAllowed, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res, ["GET"]);
  try {
    const session = await requireSession(req, res);
    if (!session) return;
    sendJson(res, 200, { authenticated: true, username: session.username, expiresAt: session.exp });
  } catch (error) {
    handleApiError(res, error);
  }
}
