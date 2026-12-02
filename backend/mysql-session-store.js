import { Store } from "express-session";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export class MySQLSessionStore extends Store {
  constructor(connection) {
    super();
    this.connection = connection;
    this.cleanupTimer = setInterval(() => {
      this.connection.execute(
        "DELETE FROM sessions WHERE expires <= ?",
        [Math.floor(Date.now() / 1000)],
        (error) => {
          if (error) this.emit("error", error);
        }
      );
    }, 15 * 60 * 1000);
    this.cleanupTimer.unref();
  }

  get(sessionId, callback) {
    this.connection.execute(
      "SELECT data FROM sessions WHERE session_id = ? AND expires > ?",
      [sessionId, Math.floor(Date.now() / 1000)],
      (error, rows) => {
        if (error) return callback(error);
        if (!rows[0]) return callback(null, null);

        try {
          return callback(null, JSON.parse(rows[0].data));
        } catch (parseError) {
          return callback(parseError);
        }
      }
    );
  }

  set(sessionId, sessionData, callback) {
    const expires = this.getExpiration(sessionData);
    if (!expires) {
      return callback(new Error("A sessão possui uma data de expiração inválida."));
    }

    this.connection.execute(
      `INSERT INTO sessions (session_id, expires, data) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE expires = VALUES(expires), data = VALUES(data)`,
      [sessionId, Math.floor(expires / 1000), JSON.stringify(sessionData)],
      callback
    );
  }

  touch(sessionId, sessionData, callback) {
    const expires = this.getExpiration(sessionData);
    if (!expires) {
      return callback(new Error("A sessão possui uma data de expiração inválida."));
    }

    this.connection.execute(
      "UPDATE sessions SET expires = ? WHERE session_id = ?",
      [Math.floor(expires / 1000), sessionId],
      callback
    );
  }

  destroy(sessionId, callback) {
    this.connection.execute(
      "DELETE FROM sessions WHERE session_id = ?",
      [sessionId],
      callback
    );
  }

  close() {
    clearInterval(this.cleanupTimer);
  }

  getExpiration(sessionData) {
    const cookieExpiration = sessionData.cookie?.expires;
    const expiration = cookieExpiration
      ? new Date(cookieExpiration).getTime()
      : Date.now() + SESSION_TTL_MS;
    return Number.isFinite(expiration) && expiration > Date.now() ? expiration : null;
  }
}
