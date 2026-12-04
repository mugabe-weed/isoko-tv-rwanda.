import bcrypt from 'bcryptjs';
import { env } from '../../config/environment.ts';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
} from '../../middleware/errorHandler.ts';
import {
  registerAuthUserLookup,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../middleware/auth.ts';
import { recordAuditLog } from '../../services/auditService.ts';
import { sendMailIfConfigured } from '../../services/mailerService.ts';
import type { AuthUser } from '../../types/index.ts';
import { generateId, generateOpaqueToken, sha256 } from '../../utils/crypto.ts';
import { authRepository } from './auth.repository.ts';

registerAuthUserLookup((userId) => authRepository.findById(userId));

const BCRYPT_ROUNDS = env.isTest ? 4 : 12;

export interface AuthSessionResult {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

async function issueSession(user: AuthUser): Promise<AuthSessionResult> {
  const tokenId = generateId('rt');
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user.id, tokenId);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await authRepository.saveRefreshToken({
    id: tokenId,
    userId: user.id,
    tokenHash: sha256(refreshToken),
    expiresAt,
  });

  return { user, accessToken, refreshToken };
}

export const authService = {
  async getBootstrapStatus(): Promise<{ needsBootstrap: boolean }> {
    const count = await authRepository.countUsers();
    return { needsBootstrap: count === 0 };
  },

  async bootstrapAdmin(input: {
    email: string;
    fullName: string;
    location?: string;
    password: string;
    bootstrapToken?: string;
    ipAddress?: string;
  }): Promise<AuthSessionResult> {
    if (env.adminBootstrapToken && input.bootstrapToken !== env.adminBootstrapToken) {
      throw new ForbiddenError('Invalid admin bootstrap token');
    }

    const totalUsers = await authRepository.countUsers();
    if (totalUsers > 0) {
      throw new ConflictError('Platform administrator already initialized');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await authRepository.createUser({
      email: input.email,
      fullName: input.fullName,
      location: input.location || 'Kigali, Rwanda',
      passwordHash,
      role: 'SUPER_ADMIN',
    });

    await recordAuditLog({
      actorUserId: user.id,
      actorEmail: user.email,
      action: 'AUTH_BOOTSTRAP_ADMIN',
      resourceType: 'user',
      resourceId: user.id,
      ipAddress: input.ipAddress,
    });

    return issueSession(user);
  },

  async registerViewer(input: {
    email: string;
    fullName: string;
    location?: string;
    password: string;
  }): Promise<AuthSessionResult> {
    const existing = await authRepository.findInternalByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const user = await authRepository.createUser({
      email: input.email,
      fullName: input.fullName,
      location: input.location || 'Rwanda',
      passwordHash,
      role: 'VIEWER',
    });

    return issueSession(user);
  },

  async login(input: { email: string; password: string }): Promise<AuthSessionResult> {
    const userRecord = await authRepository.findInternalByEmail(input.email);
    if (!userRecord) {
      throw new UnauthorizedError('Invalid email or password');
    }
    if (!userRecord.isActive) {
      throw new UnauthorizedError('Account is inactive');
    }
    if (userRecord.isBlocked) {
      throw new ForbiddenError('Account has been suspended by moderation');
    }

    const valid = await bcrypt.compare(input.password, userRecord.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    await authRepository.updateLastLogin(userRecord.id);
    const { passwordHash: _ph, ...safeUser } = userRecord;
    return issueSession(safeUser);
  },

  async refresh(refreshToken: string): Promise<AuthSessionResult> {
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    const tokenHash = sha256(refreshToken);
    const stored = await authRepository.findValidRefreshToken(tokenHash);
    if (!stored || stored.userId !== decoded.sub) {
      throw new UnauthorizedError('Refresh session revoked or expired');
    }

    await authRepository.revokeRefreshToken(tokenHash);

    const user = await authRepository.findById(decoded.sub);
    if (!user || !user.isActive || user.isBlocked) {
      throw new UnauthorizedError('User session unavailable');
    }

    return issueSession(user);
  },

  async logout(refreshToken?: string): Promise<void> {
    if (refreshToken) {
      await authRepository.revokeRefreshToken(sha256(refreshToken));
    }
  },

  async requestPasswordReset(email: string): Promise<{ accepted: true; emailDelivery: string }> {
    const user = await authRepository.findInternalByEmail(email);
    if (!user) {
      return { accepted: true, emailDelivery: 'ignored' };
    }

    const rawToken = generateOpaqueToken(24);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await authRepository.setResetToken(user.id, sha256(rawToken), expiresAt);

    const resetLink = `${env.appUrl || 'http://localhost:3000'}/admin?resetToken=${rawToken}`;
    const delivery = await sendMailIfConfigured({
      to: user.email,
      subject: 'ISOKO TV RWANDA — Password Reset Request',
      text: `Use this link within 60 minutes to reset your ISOKO TV RWANDA password:\n${resetLink}`,
    });

    return { accepted: true, emailDelivery: delivery };
  },

  async confirmPasswordReset(token: string, newPassword: string): Promise<void> {
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    const userId = await authRepository.resetPasswordByTokenHash(sha256(token), passwordHash);
    if (!userId) {
      throw new BadRequestError('Reset token is invalid or has expired');
    }
    await authRepository.revokeAllUserRefreshTokens(userId);
  },
};
