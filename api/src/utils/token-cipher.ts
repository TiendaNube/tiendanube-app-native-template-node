import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const PREFIX = "enc:v1";

export const getTokenEncryptionKey = () => {
  const key = process.env.TOKEN_ENCRYPTION_KEY || "";
  if (!/^[0-9a-fA-F]{64}$/.test(key)) {
    throw new Error("TOKEN_ENCRYPTION_KEY must be 32 bytes encoded as 64 hex characters");
  }
  return Buffer.from(key, "hex");
};

export const isEncryptedToken = (value: unknown) =>
  typeof value === "string" && value.startsWith(`${PREFIX}:`);

export const encryptToken = (token: string, context: string): string => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getTokenEncryptionKey(), iv);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [PREFIX, iv.toString("base64"), cipher.getAuthTag().toString("base64"), data.toString("base64")].join(":");
};

export const decryptToken = (value: string, context: string): string => {
  const parts = value.split(":");
  if (parts.length !== 5 || `${parts[0]}:${parts[1]}` !== PREFIX) {
    throw new Error("Stored token is not encrypted");
  }
  const [iv, tag, data] = parts.slice(2).map((part) => Buffer.from(part, "base64"));
  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error("Stored token is malformed");
  }
  const decipher = createDecipheriv("aes-256-gcm", getTokenEncryptionKey(), iv, { authTagLength: 16 });
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
};
