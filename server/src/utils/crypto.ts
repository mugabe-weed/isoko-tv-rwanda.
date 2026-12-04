import crypto from 'node:crypto';

export function generateId(prefix = ''): string {
  const uuid = crypto.randomUUID();
  return prefix ? `${prefix}-${uuid}` : uuid;
}

export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function anonymizeSession(ip: string, userAgent: string): string {
  const daySalt = new Date().toISOString().slice(0, 10);
  return sha256(`${daySalt}:${ip}:${userAgent}`).slice(0, 24);
}

/**
 * Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) and quote CSV cells safely.
 */
export function toSafeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}
