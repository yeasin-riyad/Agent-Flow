
import crypto from "crypto";

const getEncryptionKey = () => {
  const key = process.env.GOOGLE_TOKEN_ENCRYPTION_KEY;

  if (!key) {
    throw new Error("GOOGLE_TOKEN_ENCRYPTION_KEY is missing.");
  }

  const decodedKey = Buffer.from(key, "base64");

  if (decodedKey.length !== 32) {
    throw new Error(
      "Encryption key must be a Base64-encoded 32-byte key."
    );
  }

  return decodedKey;
};

export const encryptToken = (token) => {
  if (!token) return null;

  const iv = crypto.randomBytes(12);

  const cipher = crypto.createCipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    iv
  );

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(".");
};

export const decryptToken = (encryptedToken) => {
  if (!encryptedToken) return null;

  const [iv, authTag, encrypted] = encryptedToken.split(".");

  if (!iv || !authTag || !encrypted) {
    throw new Error("Invalid encrypted token format.");
  }

  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(iv, "base64")
  );

  decipher.setAuthTag(Buffer.from(authTag, "base64"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encrypted, "base64")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
};
