import type { NextFunction, Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/environment.ts';
import type { AuthUser, RoleName } from '../types/index.ts';
import { ForbiddenError, UnauthorizedError } from './errorHandler.ts';

export const ACCESS_COOKIE_NAME = 'isoko_access_token';
export const REFRESH_COOKIE_NAME = 'isoko_refresh_token';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  roles: RoleName[];
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type: 'refresh';
}

declare module 'express-serve-static-core' {
  interface Request {
    authUser?: AuthUser;
    authMethod?: 'bearer' | 'cookie';
  }
}

export function signAccessToken(user: Pick<AuthUser, 'id' | 'email' | 'roles'>): string {
  const payload: AccessTokenPayload = {
    sub: user.id,
    email: user.email,
    roles: user.roles,
    type: 'access',
  };
  return jwt.sign(payload, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpiresIn as SignOptions['expiresIn'],
  });
}

export function signRefreshToken(userId: string, tokenId: string): string {
  const payload: RefreshTokenPayload = {
    sub: userId,
    jti: tokenId,
    type: 'refresh',
  };
  return jwt.sign(payload, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiresIn as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, env.jwt.accessSecret) as AccessTokenPayload;
  if (decoded.type !== 'access' || !decoded.sub) {
    throw new UnauthorizedError('Invalid access token');
  }
  return decoded;
}

export function verifyRefreshToken(token: string): RefreshTokenPayload {
  const decoded = jwt.verify(token, env.jwt.refreshSecret) as RefreshTokenPayload;
  if (decoded.type !== 'refresh' || !decoded.sub || !decoded.jti) {
    throw new UnauthorizedError('Invalid refresh token');
  }
  return decoded;
}

function isSecureRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.get('x-forwarded-proto');
  return proto === 'https';
}

export function setAuthCookies(
  req: Request,
  res: Response,
  accessToken: string,
  refreshToken: string
): void {
  const secure = isSecureRequest(req) || env.isProduction;
  const sameSite: 'none' | 'lax' = secure ? 'none' : 'lax';

  res.cookie(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    secure,
    sameSite,
    partitioned: secure,
    path: '/api',
    maxAge: 15 * 60 * 1000,
  });

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure,
    sameSite,
    partitioned: secure,
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(req: Request, res: Response): void {
  const secure = isSecureRequest(req) || env.isProduction;
  const sameSite: 'none' | 'lax' = secure ? 'none' : 'lax';

  res.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure,
    sameSite,
    partitioned: secure,
    path: '/api',
  });
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure,
    sameSite,
    partitioned: secure,
    path: '/api/auth',
  });
}

let userLookupFn: ((userId: string) => Promise<AuthUser | null>) | null = null;

export function registerAuthUserLookup(fn: (userId: string) => Promise<AuthUser | null>): void {
  userLookupFn = fn;
}

export function extractTokenFromRequest(req: Request): {
  token: string | null;
  method: 'bearer' | 'cookie' | null;
} {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, method: 'bearer' };
  }
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return { token: cookieToken.trim(), method: 'cookie' };
  }
  return { token: null, method: null };
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const { token, method } = extractTokenFromRequest(req);
  if (!token || !method) {
    next();
    return;
  }

  try {
    const decoded = verifyAccessToken(token);
    if (userLookupFn) {
      const user = await userLookupFn(decoded.sub);
      if (user && user.isActive && !user.isBlocked) {
        req.authUser = user;
        req.authMethod = method;
      }
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
}

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { token, method } = extractTokenFromRequest(req);
    if (!token || !method) {
      throw new UnauthorizedError('Authentication required');
    }

    let decoded: AccessTokenPayload;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      throw new UnauthorizedError('Invalid or expired access token');
    }

    if (!userLookupFn) {
      throw new UnauthorizedError('Authentication service unavailable');
    }

    const user = await userLookupFn(decoded.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Account not found or inactive');
    }
    if (user.isBlocked) {
      throw new ForbiddenError('Your account has been suspended by moderation');
    }

    // CSRF protection when mutations rely on cookies without Bearer header
    if (
      method === 'cookie' &&
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())
    ) {
      const origin = req.get('origin');
      const host = req.get('x-forwarded-host') || req.get('host');
      const hasCustomHeader = req.get('x-requested-with') === 'XMLHttpRequest';

      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          if (originHost !== host && !env.corsAllowlist.includes(origin)) {
            throw new ForbiddenError('CSRF origin check failed');
          }
        } catch (e) {
          if (e instanceof ForbiddenError) throw e;
          throw new ForbiddenError('Invalid request origin');
        }
      } else if (!hasCustomHeader) {
        throw new ForbiddenError('Missing CSRF verification header');
      }
    }

    req.authUser = user;
    req.authMethod = method;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...allowedRoles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    const hasRole = req.authUser.roles.some((r) => allowedRoles.includes(r));
    if (!hasRole) {
      next(new ForbiddenError(`Requires one of roles: ${allowedRoles.join(', ')}`));
      return;
    }
    next();
  };
}

export function requirePermission(permissionCode: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }
    if (
      req.authUser.roles.includes('SUPER_ADMIN') ||
      req.authUser.permissions.includes(permissionCode)
    ) {
      next();
      return;
    }
    next(new ForbiddenError(`Missing required permission: ${permissionCode}`));
  };
}
