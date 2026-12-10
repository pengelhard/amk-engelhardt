import crypto from "node:crypto";

const passwort = process.argv[2];
if (!passwort) {
  console.error("Aufruf: node scripts/admin-hash-password.mjs <Passwort>");
  process.exit(1);
}

const salt = crypto.randomBytes(16);
const hash = crypto.pbkdf2Sync(passwort, salt, 100000, 32, "sha256");
process.stdout.write(`pbkdf2$100000$${salt.toString("hex")}$${hash.toString("hex")}\n`);
