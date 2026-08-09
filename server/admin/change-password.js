import bcrypt from "bcryptjs";
import { clearSessionCookie, requireSession, updatePassword, verifyCredentials } from "../_lib/auth.js";
import { assertSameOrigin, handleApiError, methodNotAllowed, readJson, sendJson } from "../_lib/http.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res, ["POST"]);
  try {
    assertSameOrigin(req);
    const session = await requireSession(req, res);
    if (!session) return;
    const body = await readJson(req, 30_000);
    const currentPassword = String(body.currentPassword || "");
    const newPassword = String(body.newPassword || "");
    if (newPassword.length < 10 || newPassword.length > 128) {
      return sendJson(res, 400, { error: "La nueva contraseña debe tener entre 10 y 128 caracteres." });
    }
    if (currentPassword === newPassword) return sendJson(res, 400, { error: "La nueva contraseña debe ser diferente." });
    const { valid, credentials } = await verifyCredentials(session.username, currentPassword);
    if (!valid) return sendJson(res, 401, { error: "La contraseña actual no es correcta." });
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await updatePassword(credentials.username, passwordHash);
    res.setHeader("Set-Cookie", clearSessionCookie());
    sendJson(res, 200, { ok: true, message: "Contraseña actualizada. Inicia sesión nuevamente." });
  } catch (error) {
    handleApiError(res, error);
  }
}
