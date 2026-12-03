const assert = require("node:assert/strict");
const { test } = require("node:test");
require("tsconfig-paths/register");

// Replace only the external boundaries before loading the real install handler.
const client = {};
const repository = {};
for (const [name, exports] of [
  ["@config", { tiendanubeAuthClient: client }],
  ["@repository", { userRepository: repository }],
]) {
  const id = require.resolve(name);
  require.cache[id] = { id, filename: id, loaded: true, exports };
}
const { AuthenticationController } = require("@features/auth");

function response() {
  return {
    headers: {},
    set(name, value) { this.headers[name] = value; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

test("installation exchanges the code and stores credentials before acknowledging success", async (t) => {
  const credentials = {
    access_token: "fake-access", refresh_token: "fake-refresh",
    scope: "fake-scope", user_id: 42, token_type: "bearer",
  };
  client.post = t.mock.fn(async () => credentials);
  repository.save = t.mock.fn();
  const res = response();
  await AuthenticationController.install({ query: { code: "fake-code" } }, res, assert.fail);

  assert.equal(client.post.mock.callCount(), 1);
  assert.equal(client.post.mock.calls[0].arguments[1].code, "fake-code");
  assert.deepEqual(repository.save.mock.calls.map(call => call.arguments), [[credentials]]);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.headers, { "Cache-Control": "no-store" });
  assert.deepEqual(res.body, { installed: true });
});

test("a failed save reaches error handling without acknowledging installation", async (t) => {
  const failure = new Error("fake storage error");
  client.post = async () => ({ access_token: "fake-access" });
  repository.save = () => { throw failure; };
  const res = response();
  const next = t.mock.fn();
  await AuthenticationController.install({ query: { code: "fake-code" } }, res, next);
  assert.deepEqual(next.mock.calls.map(call => call.arguments), [[failure]]);
  assert.equal(res.body, undefined);
  assert.equal(res.headers["Cache-Control"], "no-store");
});
