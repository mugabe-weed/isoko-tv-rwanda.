import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady, withTransaction } from '../../config/database.ts';
import { permissionsForRoles, previewStore, type StoredPreviewUser } from '../../services/previewStore.ts';
import type { AuthUser, RoleName } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface UserRow extends RowDataPacket {
  id: string;
  email: string;
  full_name: string;
  location: string;
  password_hash: string;
  is_active: number;
  is_blocked: number;
  reset_token_hash: string | null;
  reset_token_expires_at: Date | string | null;
  created_at: Date | string;
}

interface RoleRow extends RowDataPacket {
  id: string;
  name: RoleName;
}

interface PermRow extends RowDataPacket {
  code: string;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface RefreshTokenRow extends RowDataPacket {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date | string;
  revoked_at: Date | string | null;
}

export interface InternalUserRecord extends AuthUser {
  passwordHash: string;
}

export const authRepository = {
  async countUsers(): Promise<number> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<CountRow[]>('SELECT COUNT(*) AS total FROM users');
      return Number(rows[0]?.total ?? 0);
    }
    return previewStore.users.length;
  },

  async findById(userId: string): Promise<AuthUser | null> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<UserRow[]>(
        `SELECT id, email, full_name, location, is_active, is_blocked, created_at
         FROM users WHERE id = ? LIMIT 1`,
        [userId]
      );
      const userRow = rows[0];
      if (!userRow) return null;

      const roleRows = await dbQuery<RoleRow[]>(
        `SELECT r.id, r.name FROM roles r
         INNER JOIN user_roles ur ON ur.role_id = r.id
         WHERE ur.user_id = ?`,
        [userId]
      );
      const permRows = await dbQuery<PermRow[]>(
        `SELECT DISTINCT p.code FROM permissions p
         INNER JOIN role_permissions rp ON rp.permission_id = p.id
         INNER JOIN user_roles ur ON ur.role_id = rp.role_id
         WHERE ur.user_id = ?`,
        [userId]
      );

      return {
        id: userRow.id,
        email: userRow.email,
        fullName: userRow.full_name,
        location: userRow.location,
        roles: roleRows.map((r) => r.name),
        permissions: permRows.map((p) => p.code),
        isActive: Boolean(userRow.is_active),
        isBlocked: Boolean(userRow.is_blocked),
        createdAt: new Date(userRow.created_at).toISOString(),
      };
    }

    const found = previewStore.users.find((u) => u.id === userId);
    if (!found) return null;
    const { passwordHash: _ph, resetTokenHash: _rt, resetTokenExpiresAt: _rte, ...safeUser } = found;
    return safeUser;
  },

  async findInternalByEmail(email: string): Promise<InternalUserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (isDatabaseReady()) {
      const rows = await dbQuery<UserRow[]>(
        `SELECT id, email, full_name, location, password_hash, is_active, is_blocked, created_at
         FROM users WHERE email = ? LIMIT 1`,
        [normalized]
      );
      const userRow = rows[0];
      if (!userRow) return null;

      const full = await this.findById(userRow.id);
      if (!full) return null;
      return {
        ...full,
        passwordHash: userRow.password_hash,
      };
    }

    const found = previewStore.users.find((u) => u.email.toLowerCase() === normalized);
    if (!found) return null;
    return { ...found };
  },

  async createUser(params: {
    email: string;
    fullName: string;
    location: string;
    passwordHash: string;
    role: RoleName;
  }): Promise<AuthUser> {
    const id = generateId('usr');
    const normalized = params.email.trim().toLowerCase();
    const createdAt = new Date().toISOString();

    if (isDatabaseReady()) {
      await withTransaction(async (conn) => {
        await conn.execute(
          `INSERT INTO users (id, email, full_name, location, password_hash, is_active, is_blocked)
           VALUES (?, ?, ?, ?, ?, 1, 0)`,
          [id, normalized, params.fullName.trim(), params.location.trim() || 'Rwanda', params.passwordHash]
        );
        const [roleRows] = await conn.execute<RoleRow[]>(
          'SELECT id, name FROM roles WHERE name = ? LIMIT 1',
          [params.role]
        );
        if (!roleRows[0]) {
          throw new Error(`Role ${params.role} is not seeded in database`);
        }
        await conn.execute('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [
          id,
          roleRows[0].id,
        ]);
      });
      const created = await this.findById(id);
      if (!created) throw new Error('Failed to load created user');
      return created;
    }

    if (previewStore.users.some((u) => u.email.toLowerCase() === normalized)) {
      const dupErr = new Error('Duplicate email') as Error & { code?: string };
      dupErr.code = 'ER_DUP_ENTRY';
      throw dupErr;
    }

    const user: StoredPreviewUser = {
      id,
      email: normalized,
      fullName: params.fullName.trim(),
      location: params.location.trim() || 'Rwanda',
      passwordHash: params.passwordHash,
      roles: [params.role],
      permissions: permissionsForRoles([params.role]),
      isActive: true,
      isBlocked: false,
      createdAt,
    };
    previewStore.users.push(user);
    const { passwordHash: _ph, ...safe } = user;
    return safe;
  },

  async updateLastLogin(userId: string): Promise<void> {
    if (isDatabaseReady()) {
      await dbExecute('UPDATE users SET last_login_at = NOW() WHERE id = ?', [userId]);
    }
  },

  async saveRefreshToken(params: {
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    if (isDatabaseReady()) {
      await dbExecute(
        `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)`,
        [
          params.id,
          params.userId,
          params.tokenHash,
          params.expiresAt.toISOString().slice(0, 19).replace('T', ' '),
        ]
      );
      return;
    }

    previewStore.refreshTokens.push({
      id: params.id,
      userId: params.userId,
      tokenHash: params.tokenHash,
      expiresAt: params.expiresAt.getTime(),
      revokedAt: null,
    });
  },

  async findValidRefreshToken(tokenHash: string): Promise<{ id: string; userId: string } | null> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<RefreshTokenRow[]>(
        `SELECT id, user_id, token_hash, expires_at, revoked_at
         FROM refresh_tokens
         WHERE token_hash = ? AND revoked_at IS NULL AND expires_at > NOW()
         LIMIT 1`,
        [tokenHash]
      );
      if (!rows[0]) return null;
      return { id: rows[0].id, userId: rows[0].user_id };
    }

    const row = previewStore.refreshTokens.find(
      (t) => t.tokenHash === tokenHash && t.revokedAt === null && t.expiresAt > Date.now()
    );
    return row ? { id: row.id, userId: row.userId } : null;
  },

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    if (isDatabaseReady()) {
      await dbExecute('UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = ?', [
        tokenHash,
      ]);
      return;
    }
    const row = previewStore.refreshTokens.find((t) => t.tokenHash === tokenHash);
    if (row) row.revokedAt = Date.now();
  },

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    if (isDatabaseReady()) {
      await dbExecute(
        'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
        [userId]
      );
      return;
    }
    const now = Date.now();
    for (const row of previewStore.refreshTokens) {
      if (row.userId === userId && row.revokedAt === null) {
        row.revokedAt = now;
      }
    }
  },

  async setResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    if (isDatabaseReady()) {
      await dbExecute(
        'UPDATE users SET reset_token_hash = ?, reset_token_expires_at = ? WHERE id = ?',
        [tokenHash, expiresAt.toISOString().slice(0, 19).replace('T', ' '), userId]
      );
      return;
    }
    const user = previewStore.users.find((u) => u.id === userId);
    if (user) {
      user.resetTokenHash = tokenHash;
      user.resetTokenExpiresAt = expiresAt.getTime();
    }
  },

  async resetPasswordByTokenHash(tokenHash: string, newPasswordHash: string): Promise<string | null> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<UserRow[]>(
        `SELECT id FROM users
         WHERE reset_token_hash = ? AND reset_token_expires_at > NOW()
         LIMIT 1`,
        [tokenHash]
      );
      if (!rows[0]) return null;
      await dbExecute(
        `UPDATE users
         SET password_hash = ?, reset_token_hash = NULL, reset_token_expires_at = NULL
         WHERE id = ?`,
        [newPasswordHash, rows[0].id]
      );
      return rows[0].id;
    }

    const user = previewStore.users.find(
      (u) =>
        u.resetTokenHash === tokenHash &&
        typeof u.resetTokenExpiresAt === 'number' &&
        u.resetTokenExpiresAt > Date.now()
    );
    if (!user) return null;
    user.passwordHash = newPasswordHash;
    user.resetTokenHash = null;
    user.resetTokenExpiresAt = null;
    return user.id;
  },

  async listUsers(): Promise<AuthUser[]> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<UserRow[]>(
        'SELECT id FROM users ORDER BY created_at DESC LIMIT 200'
      );
      const users: AuthUser[] = [];
      for (const r of rows) {
        const full = await this.findById(r.id);
        if (full) users.push(full);
      }
      return users;
    }
    return previewStore.users.map(({ passwordHash: _p, resetTokenHash: _rt, resetTokenExpiresAt: _rte, ...safe }) => safe);
  },

  async setUserBlocked(userId: string, blocked: boolean): Promise<boolean> {
    if (isDatabaseReady()) {
      const res = await dbExecute('UPDATE users SET is_blocked = ? WHERE id = ?', [
        blocked ? 1 : 0,
        userId,
      ]);
      return res.affectedRows > 0;
    }
    const user = previewStore.users.find((u) => u.id === userId);
    if (!user) return false;
    user.isBlocked = blocked;
    return true;
  },

  async setUserRole(userId: string, role: RoleName): Promise<AuthUser | null> {
    if (isDatabaseReady()) {
      const roleRows = await dbQuery<RoleRow[]>(
        'SELECT id FROM roles WHERE name = ? LIMIT 1',
        [role]
      );
      if (!roleRows[0]) return null;
      await withTransaction(async (conn) => {
        await conn.execute('DELETE FROM user_roles WHERE user_id = ?', [userId]);
        await conn.execute('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [
          userId,
          roleRows[0].id,
        ]);
      });
      return this.findById(userId);
    }

    const user = previewStore.users.find((u) => u.id === userId);
    if (!user) return null;
    user.roles = [role];
    user.permissions = permissionsForRoles([role]);
    const { passwordHash: _p, ...safe } = user;
    return safe;
  },
};
