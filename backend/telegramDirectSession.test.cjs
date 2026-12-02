const assert = require("node:assert/strict");
const { test } = require("node:test");
const { inspectTelegramSession } = require("./dist/telegramDirectSession.js");

test("validates a saved Telegram session using a self lookup", async () => {
  const status = await inspectTelegramSession({
    getMe: async () => ({ className: "User" }),
  });

  assert.deepEqual(status, { status: "connected" });
});

test("only reports expiration for explicit Telegram authorization errors", async () => {
  const error = Object.assign(new Error("session revoked"), { errorMessage: "SESSION_REVOKED" });
  const status = await inspectTelegramSession({ getMe: async () => { throw error; } });

  assert.equal(status.status, "expired");
  assert.equal(status.errorCode, "SESSION_REVOKED");
});

test("reports transient or unclassified errors as unavailable, not expired", async () => {
  const status = await inspectTelegramSession({
    getMe: async () => { throw new Error("Telegram network request timed out"); },
  });

  assert.equal(status.status, "unavailable");
});
