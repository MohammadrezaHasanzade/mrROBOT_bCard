import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

const rl = createInterface({
  input: stdin,
  output: stdout,
});

const password = await rl.question("Admin password: ");

rl.close();

if (password.length < 12) {
  throw new Error("Admin password must contain at least 12 characters.");
}

const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);

console.log("\nADMIN_PASSWORD_HASH=");
console.log(`${salt.toString("hex")}:${hash.toString("hex")}`);