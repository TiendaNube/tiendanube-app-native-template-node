const assert = require("node:assert/strict");
const { after, test } = require("node:test");
const { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");
require("tsconfig-paths/register");

const originalDirectory = process.cwd();
const directory = mkdtempSync(path.join(tmpdir(), "native-token-test-"));
process.env.TOKEN_ENCRYPTION_KEY = "b".repeat(64);
process.chdir(directory);
writeFileSync("db.json", JSON.stringify({
  credentials: [
    { access_token: "legacy-secret-1", token_type: "bearer", scope: "write_products", user_id: 1 },
    { access_token: "legacy-secret-2", token_type: "bearer", scope: "write_products", user_id: 2 },
  ],
}), { mode: 0o644 });

const { userRepository } = require("@repository");
const { encryptToken, decryptToken } = require("../src/utils/token-cipher");

after(() => {
  process.chdir(originalDirectory);
  rmSync(directory, { recursive: true, force: true });
});

const stored = () => JSON.parse(readFileSync("db.json", "utf8")).credentials;

test("legacy plaintext tokens are encrypted in place on startup", () => {
  userRepository.encryptLegacyCredentials();
  assert.doesNotMatch(readFileSync("db.json", "utf8"), /legacy-secret/);
  if (process.platform !== "win32") assert.equal(statSync("db.json").mode & 0o777, 0o600);
  assert.equal(userRepository.findOne(1).access_token, "legacy-secret-1");
  assert.equal(userRepository.findOne(2).access_token, "legacy-secret-2");
});

test("installation saves only an encrypted token and the allowlisted fields", () => {
  userRepository.save({
    access_token: "new-secret-1", refresh_token: "refresh-secret", token_type: "bearer",
    scope: "write_products", user_id: 1,
  });
  const raw = readFileSync("db.json", "utf8");
  assert.doesNotMatch(raw, /legacy-secret|new-secret|refresh-secret/);
  const saved = stored().find((credential) => credential.user_id === 1);
  assert.deepEqual(Object.keys(saved).sort(), ["access_token", "scope", "token_type", "user_id"]);
  assert.match(saved.access_token, /^enc:v1:/);
  assert.equal(userRepository.findOne(1).access_token, "new-secret-1");
  assert.equal(userRepository.findOne(2).access_token, "legacy-secret-2");
});

test("a ciphertext moved to another store or tampered with is treated as missing", () => {
  const credentials = stored();
  const one = credentials.find((credential) => credential.user_id === 1);
  writeFileSync("db.json", JSON.stringify({ credentials: [
    { ...one, user_id: 3 },
    { ...one, user_id: 4, access_token: "plaintext-token-not-migrated" },
    ...credentials,
  ] }));
  assert.throws(() => userRepository.findOne(3), (error) => error.statusCode === 404);
  assert.throws(() => userRepository.findOne(4), (error) => error.statusCode === 404);
});

test("tampered, truncated or wrong-key ciphertexts are rejected", () => {
  const value = encryptToken("secret", "tiendanube:1");
  const [prefix, version, iv, tag, data] = value.split(":");
  const truncated = [prefix, version, iv, Buffer.from(tag, "base64").subarray(0, 4).toString("base64"), data].join(":");
  const flipped = Buffer.from(data, "base64");
  flipped[0] ^= 1;
  assert.throws(() => decryptToken("plaintext-token", "tiendanube:1"), /not encrypted/);
  assert.throws(() => decryptToken(truncated, "tiendanube:1"), /malformed/);
  assert.throws(() => decryptToken([prefix, version, iv, tag, flipped.toString("base64")].join(":"), "tiendanube:1"));
  assert.throws(() => decryptToken(value, "tiendanube:2"));
  process.env.TOKEN_ENCRYPTION_KEY = "c".repeat(64);
  assert.throws(() => decryptToken(value, "tiendanube:1"));
  process.env.TOKEN_ENCRYPTION_KEY = "b".repeat(64);
  assert.equal(decryptToken(value, "tiendanube:1"), "secret");
});

test("the API refuses to start without a valid TOKEN_ENCRYPTION_KEY", (t) => {
  t.mock.method(require("dotenv"), "config", () => ({}));
  const previous = { ...process.env };
  Object.assign(process.env, {
    TIENDANUBE_AUTENTICATION_URL: "https://auth.example.invalid",
    TIENDANUBE_API_URL: "https://api.example.invalid",
    CLIENT_SECRET: "unit-test-client-secret", CLIENT_ID: "unit-test",
    CLIENT_EMAIL: "test@example.invalid", SECRET_KEY: "a".repeat(64),
    TOKEN_ENCRYPTION_KEY: "not-a-key",
  });
  try {
    assert.throws(() => require("../src/index"), /TOKEN_ENCRYPTION_KEY/);
  } finally {
    process.env = previous;
  }
});
