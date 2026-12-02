const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { validateEnvironment } = require("../src/config/environment");

const configured = {
  TIENDANUBE_AUTENTICATION_URL: "https://auth.example.invalid",
  TIENDANUBE_API_URL: "https://api.example.invalid",
  CLIENT_SECRET: "unit-test-client-secret",
  CLIENT_ID: "unit-test",
  CLIENT_EMAIL: "test@example.invalid",
  SECRET_KEY: randomBytes(32).toString("hex"),
};

for (const secret of [undefined, "", "   "]) {
  test(`startup rejects SECRET_KEY = ${JSON.stringify(secret)}`, () => {
    assert.throws(
      () => validateEnvironment({ ...configured, SECRET_KEY: secret }),
      /Missing required environment variables: SECRET_KEY/
    );
  });
}

for (const mode of [undefined, "production", "staging", "test"]) {
  test(`startup rejects the public placeholder with NODE_ENV=${mode}`, () => {
    assert.throws(
      () => validateEnvironment({ ...configured, NODE_ENV: mode, SECRET_KEY: "THE_SECRET" }),
      /SECRET_KEY requires NODE_ENV=development/
    );
  });
}

test("only explicit local Developer Mode accepts the developer key", () => {
  assert.equal(validateEnvironment({
    ...configured, NODE_ENV: "development", SECRET_KEY: "THE_SECRET",
  }), "THE_SECRET");
});

test("startup supplies the exact configured key for JWT verification", () => {
  assert.equal(validateEnvironment(configured), configured.SECRET_KEY);
});

test("startup still requires the app credentials", () => {
  assert.throws(() => validateEnvironment({ ...configured, CLIENT_ID: "" }), /CLIENT_ID/);
});

test("the API entry point stops on missing SECRET_KEY before loading routes", (t) => {
  t.mock.method(require("dotenv"), "config", () => ({}));
  const previous = process.env.SECRET_KEY;
  delete process.env.SECRET_KEY;
  try {
    assert.throws(() => require("../src/index"), /Missing required environment variables: .*SECRET_KEY/);
  } finally {
    if (previous !== undefined) process.env.SECRET_KEY = previous;
  }
});

test("the configured JWT strategy rejects a developer-key signature before user lookup", (t) => {
  require("tsconfig-paths/register");
  const repositoryPath = require.resolve("@repository");
  require.cache[repositoryPath] = { exports: {
    userRepository: { findOne: () => assert.fail("unexpected repository access") },
  }};
  t.after(() => { delete require.cache[repositoryPath]; });
  const passport = require("passport");
  const registration = t.mock.method(passport, "use", () => {});
  const { configureJwtStrategy } = require("../src/utils/passaport-strategy");
  configureJwtStrategy(validateEnvironment(configured));
  const strategy = registration.mock.calls[0].arguments[0];
  const rejection = t.mock.fn();
  strategy.fail = rejection;
  // Fixed HS256 fixture with an empty payload signed by the local developer key.
  strategy.authenticate({ headers: { authorization: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.QFGcVap9OJ337gaTjoImDnthFRT7PiUKKV3nYc-AqCw" } });
  assert.equal(rejection.mock.callCount(), 1);
  assert.match(rejection.mock.calls[0].arguments[0].message, /invalid signature/);
});
