// Usage: node build/encrypt_questions.js questions.json "password" interview.enc.js
// Encrypts the question list with AES-256-GCM (key from PBKDF2-SHA256, 200000 rounds).
// The password is never stored in this repo.
const crypto = require("crypto"), fs = require("fs");
const [file, pw, out] = process.argv.slice(2);
if (!file || !pw || !out) { console.error("usage: node encrypt_questions.js questions.json password out.js"); process.exit(1); }
const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12);
const key = crypto.pbkdf2Sync(pw, salt, 200000, 32, "sha256");
const c = crypto.createCipheriv("aes-256-gcm", key, iv);
const enc = Buffer.concat([c.update(fs.readFileSync(file)), c.final(), c.getAuthTag()]);
const b = (x) => x.toString("base64");
fs.writeFileSync(out, "window.INTERVIEW_ENC=" + JSON.stringify({ s: b(salt), i: b(iv), c: b(enc), n: 200000 }) + ";\n");
console.log("written", out, enc.length, "bytes");
