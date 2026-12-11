import "server-only";

import {
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";

function deriveKey(
  password: string,
  salt: Buffer
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(key);
    });
  });
}

export async function hashPassword(
  password: string
): Promise<string> {
  const salt = randomBytes(16);

  const hash = await deriveKey(password, salt);

  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  if (!password || password.length > 256) return false;

  const parts = storedHash.split(":");

  if (parts.length !== 2) return false;

  const [saltHex, hashHex] = parts;

  if (
    !/^[a-f0-9]{32}$/i.test(saltHex) ||
    !/^[a-f0-9]{128}$/i.test(hashHex)
  ) {
    return false;
  }

  const salt = Buffer.from(saltHex, "hex");
  const expectedHash = Buffer.from(hashHex, "hex");

  const actualHash = await deriveKey(password, salt);

  return (
    actualHash.length === expectedHash.length &&
    timingSafeEqual(actualHash, expectedHash)
  );
}