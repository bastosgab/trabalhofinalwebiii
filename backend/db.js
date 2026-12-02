import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import mysql from "mysql2";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const requiredVariables = ["MYSQL_HOST", "MYSQL_USER", "MYSQL_DATABASE"];
const missingVariables = requiredVariables.filter((name) => !process.env[name]);

if (missingVariables.length > 0) {
  throw new Error(
    `Configure as variáveis do MySQL no arquivo .env: ${missingVariables.join(", ")}.`
  );
}

const connectionPool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  charset: "utf8mb4",
  supportBigNumbers: true,
  bigNumberStrings: true,
  ssl: process.env.MYSQL_SSL === "true" ? {} : undefined
});

export const pool = connectionPool.promise();
export const sessionConnection = connectionPool;
