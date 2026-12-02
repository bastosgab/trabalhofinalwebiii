import test from "node:test";
import assert from "node:assert/strict";
import { MySQLSessionStore } from "../mysql-session-store.js";

function createStore() {
  const calls = [];
  const connection = {
    execute(sql, values, callback) {
      calls.push({ sql, values });
      callback(null, []);
    }
  };
  const store = new MySQLSessionStore(connection);
  return { store, calls };
}

test("persists session data and its expiry using parameterized SQL", async () => {
  const { store, calls } = createStore();
  const sessionData = {
    cookie: { expires: new Date(Date.now() + 60_000).toISOString() },
    passport: { user: "42" }
  };

  await new Promise((resolve, reject) => {
    store.set("session-id", sessionData, (error) => error ? reject(error) : resolve());
  });

  assert.match(calls[0].sql, /INSERT INTO sessions/);
  assert.equal(calls[0].values[0], "session-id");
  assert.equal(JSON.parse(calls[0].values[2]).passport.user, "42");
  store.close();
});

test("rejects sessions with invalid expiration dates", async () => {
  const { store, calls } = createStore();
  const error = await new Promise((resolve) => {
    store.set("session-id", { cookie: { expires: "invalid" } }, resolve);
  });

  assert.match(error.message, /expiração inválida/);
  assert.equal(calls.length, 0);
  store.close();
});

test("returns parsed session data from MySQL", async () => {
  const connection = {
    execute(_sql, _values, callback) {
      callback(null, [{ data: '{"passport":{"user":"42"}}' }]);
    }
  };
  const store = new MySQLSessionStore(connection);
  const data = await new Promise((resolve, reject) => {
    store.get("session-id", (error, value) => error ? reject(error) : resolve(value));
  });

  assert.equal(data.passport.user, "42");
  store.close();
});
