import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { RowDataPacket } from 'mysql2/promise';
import { closeDatabasePool, getPool, isDatabaseReady, testDatabaseConnection } from '../config/database.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.resolve(__dirname, '../../migrations');

export function parseSqlStatements(sqlContent: string): string[] {
  return sqlContent
    .split(/;\s*(?:\r?\n|$)/)
    .map((chunk) =>
      chunk
        .split(/\r?\n/)
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n')
        .trim()
    )
    .filter((s) => s.length > 0);
}

export async function runMigrations(): Promise<{ applied: string[]; skipped: string[] }> {
  if (!isDatabaseReady()) {
    const status = await testDatabaseConnection();
    if (!status.configured || !status.connected) {
      throw new Error(
        status.error || 'MySQL environment variables are not configured. Set MYSQL_* before running migrations.'
      );
    }
  }

  const pool = getPool();
  if (!pool) throw new Error('Database pool unavailable');

  const files = (await fs.readdir(MIGRATIONS_DIR))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(64) PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  const [existingRows] = await pool.query<RowDataPacket[]>(
    'SELECT version FROM schema_migrations'
  );
  const existing = new Set(existingRows.map((r) => String(r.version)));

  const applied: string[] = [];
  const skipped: string[] = [];

  for (const file of files) {
    if (existing.has(file)) {
      skipped.push(file);
      continue;
    }

    const sqlContent = await fs.readFile(path.join(MIGRATIONS_DIR, file), 'utf8');
    const statements = parseSqlStatements(sqlContent);

    const conn = await pool.getConnection();
    try {
      for (const stmt of statements) {
        await conn.query(stmt);
      }
      await conn.execute('INSERT IGNORE INTO schema_migrations (version) VALUES (?)', [file]);
      applied.push(file);
    } finally {
      conn.release();
    }
  }

  return { applied, skipped };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runMigrations()
    .then((res) => {
      console.log('Migrations complete:', res);
      return closeDatabasePool();
    })
    .catch((err) => {
      console.error('Migration failed:', err instanceof Error ? err.message : err);
      process.exitCode = 1;
    });
}
