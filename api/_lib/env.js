const REQUIRED_SERVER_ENV = [
  "ADMIN_USERNAME",
  "ADMIN_PASSWORD_HASH",
  "SESSION_SECRET",
  "DATABASE_URL",
  "STORAGE_TOKEN"
];

export function getEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    const error = new Error(`Falta la variable de entorno requerida: ${name}`);
    error.code = "ENV_MISSING";
    throw error;
  }
  return value;
}

export function validateServerEnv() {
  REQUIRED_SERVER_ENV.forEach(getEnv);
  if (getEnv("SESSION_SECRET").length < 32) {
    throw new Error("SESSION_SECRET debe contener al menos 32 caracteres.");
  }
  if (!getEnv("ADMIN_PASSWORD_HASH").startsWith("$2")) {
    throw new Error("ADMIN_PASSWORD_HASH debe ser un hash bcrypt válido.");
  }
}

export function isProduction() {
  return process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
}
