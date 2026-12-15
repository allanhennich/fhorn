/**
 * Aplica, em ordem, os arquivos migrations/NNN_*.sql ainda não registrados
 * em schema_migrations. Uso: npm run migrate
 */
import 'dotenv/config';
import { readdir, readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';

const dir = new URL('./', import.meta.url);
const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env;
if (!DB_HOST || !DB_NAME || !DB_USER) {
  console.error('Defina DB_HOST, DB_NAME, DB_USER e DB_PASSWORD no .env.');
  process.exit(1);
}

const db = await mysql.createConnection({
  host: DB_HOST, port: Number(DB_PORT) || 3306, database: DB_NAME,
  user: DB_USER, password: DB_PASSWORD, multipleStatements: true, charset: 'utf8mb4',
});

try {
  console.log(`Banco: ${DB_NAME} em ${DB_HOST}:${DB_PORT || 3306}`);
  const [found] = await db.query("SHOW TABLES LIKE 'schema_migrations'");
  const [rows] = found.length ? await db.query('SELECT version FROM schema_migrations') : [[]];
  const applied = new Set(rows.map((r) => r.version));

  const files = (await readdir(dir)).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort();
  for (const file of files) {
    const version = file.replace(/\.sql$/, '');
    if (applied.has(version)) {
      console.log(`  já aplicada: ${version}`);
      continue;
    }
    await db.query(await readFile(new URL(file, dir), 'utf8'));
    await db.query('INSERT IGNORE INTO schema_migrations (version) VALUES (?)', [version]);
    console.log(`  aplicada:    ${version}`);
  }
} finally {
  await db.end();
}
