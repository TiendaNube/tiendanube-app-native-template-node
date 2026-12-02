const requiredEnvKeys = [
  "TIENDANUBE_AUTENTICATION_URL",
  "TIENDANUBE_API_URL",
  "CLIENT_SECRET",
  "CLIENT_ID",
  "CLIENT_EMAIL",
  "SECRET_KEY",
] as const;

export function validateEnvironment(env: NodeJS.ProcessEnv): string {
  const missing = requiredEnvKeys.filter(key => !env[key]?.trim());
  const secret = env.SECRET_KEY;
  if (missing.length || !secret) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
  if (secret.trim() === "THE_SECRET" && env.NODE_ENV !== "development") {
    throw new Error("The local Developer Mode SECRET_KEY requires NODE_ENV=development");
  }
  return secret;
}
