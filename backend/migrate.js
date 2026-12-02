import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { readdir, readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const requiredVariables = ["MYSQL_HOST", "MYSQL_USER", "MYSQL_DATABASE"];
const missingVariables = requiredVariables.filter((name) => !process.env[name]);
if (missingVariables.length > 0) {
  throw new Error(
    `Configure as variáveis do MySQL no arquivo .env: ${missingVariables.join(", ")}.`
  );
}

const connection = await mysql.createConnection({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE,
  charset: "utf8mb4",
  supportBigNumbers: true,
  bigNumberStrings: true,
  ssl: process.env.MYSQL_SSL === "true" ? {} : undefined
});

try {
  await connection.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      migration VARCHAR(255) NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (migration)
    ) ENGINE=InnoDB DEFAULT CHARACTER SET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [lockRows] = await connection.query(
    "SELECT GET_LOCK('cambio-claro-schema-migrations', 30) AS acquired"
  );
  if (Number(lockRows[0].acquired) !== 1) {
    throw new Error("Não foi possível adquirir o bloqueio para executar as migrações.");
  }

  try {
    const directory = new URL("./migrations/", import.meta.url);
    const migrations = (await readdir(directory))
      .filter((name) => /^\d+_.+\.sql$/.test(name))
      .sort();
    const [appliedRows] = await connection.query(
      "SELECT migration FROM schema_migrations"
    );
    const applied = new Set(appliedRows.map((row) => row.migration));

    for (const migration of migrations) {
      if (applied.has(migration)) {
        console.log(`Já aplicada: ${migration}`);
        continue;
      }

      const contents = await readFile(new URL(migration, directory), "utf8");
      const statements = contents
        .split(";")
        .map((statement) => statement.trim())
        .filter(Boolean);

      for (const statement of statements) {
        await connection.query(statement);
      }
      await connection.execute(
        "INSERT INTO schema_migrations (migration) VALUES (?)",
        [migration]
      );
      console.log(`Aplicada: ${migration}`);
    }

    console.log("Migrações concluídas.");
  } finally {
    await connection.query("SELECT RELEASE_LOCK('cambio-claro-schema-migrations')");
  }
} finally {
  await connection.end();
}
