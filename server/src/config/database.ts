import fs from 'node:fs';
import mysql, { type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket, type SslOptions } from 'mysql2/promise';
import { env, hasMysqlConfig } from './environment.ts';

let pool: Pool | null = null;
let databaseConnected = false;
let lastDatabaseError: string | null = null;

const SYSTEM_CA_CANDIDATES = [
  '/etc/ssl/certs/ca-certificates.crt',
  '/etc/ssl/cert.pem',
  '/etc/pki/tls/certs/ca-bundle.crt',
];

export function resolveMysqlSslOptions(options: {
  ssl: boolean;
  sslCa: string;
  host: string;
}): SslOptions | undefined {
  const isTiDbCloud = options.host.toLowerCase().endsWith('.tidbcloud.com');
  const shouldUseSsl = options.ssl || Boolean(options.sslCa) || isTiDbCloud;
  if (!shouldUseSsl) {
    return undefined;
  }

  const baseSsl: SslOptions = {
    rejectUnauthorized: true,
    minVersion: 'TLSv1.2',
  };

  const caInput = options.sslCa.trim();
  if (!caInput) {
    return baseSsl;
  }

  if (caInput.includes('-----BEGIN CERTIFICATE-----')) {
    return {
      ...baseSsl,
      ca: caInput.replace(/\\n/g, '\n'),
    };
  }

  if (fs.existsSync(caInput)) {
    return {
      ...baseSsl,
      ca: fs.readFileSync(caInput, 'utf8'),
    };
  }

  // Fallback for cross-OS CA paths (e.g. /etc/ssl/cert.pem on Debian/Ubuntu Linux containers)
  const fallbackCa = SYSTEM_CA_CANDIDATES.find((candidate) => fs.existsSync(candidate));
  if (fallbackCa) {
    return {
      ...baseSsl,
      ca: fs.readFileSync(fallbackCa, 'utf8'),
    };
  }

  // Fallback to Node.js built-in TLS root trust store
  return baseSsl;
}

function buildPoolOptions(): mysql.PoolOptions {
  const ssl = resolveMysqlSslOptions({
    ssl: env.mysql.ssl,
    sslCa: env.mysql.sslCa,
    host: env.mysql.host,
  });

  if (env.mysql.url) {
    return {
      uri: env.mysql.url,
      waitForConnections: true,
      connectionLimit: env.mysql.connectionLimit,
      queueLimit: 0,
      connectTimeout: 10000,
      enableKeepAlive: true,
      charset: 'utf8mb4',
      ssl,
    } as mysql.PoolOptions;
  }

  return {
    host: env.mysql.host,
    port: env.mysql.port,
    user: env.mysql.user,
    password: env.mysql.password,
    database: env.mysql.database,
    waitForConnections: true,
    connectionLimit: env.mysql.connectionLimit,
    queueLimit: 0,
    connectTimeout: 10000,
    enableKeepAlive: true,
    charset: 'utf8mb4',
    ssl,
  };
}

export function getPool(): Pool | null {
  if (!hasMysqlConfig()) {
    return null;
  }
  if (!pool) {
    pool = mysql.createPool(buildPoolOptions());
  }
  return pool;
}

export async function testDatabaseConnection(): Promise<{
  configured: boolean;
  connected: boolean;
  error: string | null;
}> {
  if (!hasMysqlConfig()) {
    databaseConnected = false;
    lastDatabaseError = null;
    return { configured: false, connected: false, error: null };
  }

  const activePool = getPool();
  if (!activePool) {
    databaseConnected = false;
    return { configured: false, connected: false, error: 'Pool unavailable' };
  }

  try {
    const conn = await activePool.getConnection();
    await conn.ping();
    conn.release();
    databaseConnected = true;
    lastDatabaseError = null;
    return { configured: true, connected: true, error: null };
  } catch (err) {
    databaseConnected = false;
    lastDatabaseError = err instanceof Error ? err.message : 'Database connection failed';
    return { configured: true, connected: false, error: lastDatabaseError };
  }
}

export function isDatabaseReady(): boolean {
  return hasMysqlConfig() && databaseConnected && pool !== null;
}

export function getDatabaseStatus(): {
  configured: boolean;
  connected: boolean;
  mode: 'mysql' | 'preview_memory';
  error: string | null;
} {
  return {
    configured: hasMysqlConfig(),
    connected: databaseConnected,
    mode: isDatabaseReady() ? 'mysql' : 'preview_memory',
    error: lastDatabaseError,
  };
}

export async function dbQuery<T extends RowDataPacket[]>(
  sql: string,
  params: unknown[] = []
): Promise<T> {
  const activePool = getPool();
  if (!activePool || !databaseConnected) {
    throw new Error('MySQL database pool is not connected');
  }
  const [rows] = await activePool.execute<T>(sql, params as Parameters<Pool['execute']>[1]);
  return rows;
}

export async function dbExecute(
  sql: string,
  params: unknown[] = []
): Promise<ResultSetHeader> {
  const activePool = getPool();
  if (!activePool || !databaseConnected) {
    throw new Error('MySQL database pool is not connected');
  }
  const [result] = await activePool.execute<ResultSetHeader>(
    sql,
    params as Parameters<Pool['execute']>[1]
  );
  return result;
}

export async function withTransaction<T>(
  fn: (connection: PoolConnection) => Promise<T>
): Promise<T> {
  const activePool = getPool();
  if (!activePool || !databaseConnected) {
    throw new Error('MySQL database pool is not connected');
  }
  const connection = await activePool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await fn(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function closeDatabasePool(): Promise<void> {
  databaseConnected = false;
  if (pool) {
    await pool.end();
    pool = null;
  }
}
