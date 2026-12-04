/**
 * Secure API Client for ISOKO TV RWANDA backend (/api/*).
 *
 * Access tokens are kept exclusively in JS memory (never localStorage/sessionStorage),
 * paired with HTTP-only refresh cookies and explicit CSRF verification headers.
 */

let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface ApiEnvelope<T> {
  ok: boolean;
  data: T;
  meta?: Record<string, unknown>;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

async function attemptRefreshToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      });
      if (!res.ok) {
        inMemoryAccessToken = null;
        return null;
      }
      const json = (await res.json()) as ApiEnvelope<{ accessToken: string }>;
      const next = json.data?.accessToken ?? null;
      inMemoryAccessToken = next;
      return next;
    } catch {
      inMemoryAccessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuthRetry?: boolean } = {}
): Promise<ApiEnvelope<T>> {
  const { skipAuthRetry, headers: customHeaders, ...rest } = options;

  const headers = new Headers(customHeaders);
  if (!headers.has('Content-Type') && !(rest.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'XMLHttpRequest');
  if (inMemoryAccessToken) {
    headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
  }

  const response = await fetch(path, {
    ...rest,
    credentials: 'include',
    headers,
  });

  if (response.status === 401 && !skipAuthRetry && !path.startsWith('/api/auth/')) {
    const newToken = await attemptRefreshToken();
    if (newToken) {
      return apiRequest<T>(path, { ...options, skipAuthRetry: true });
    }
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new ApiError(response.status, 'HTTP_ERROR', `Request failed (${response.status})`);
    }
    const text = (await response.text()) as unknown as T;
    return { ok: true, data: text };
  }

  const json = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !json.ok) {
    throw new ApiError(
      response.status,
      json.error?.code || 'API_ERROR',
      json.error?.message || `Request failed (${response.status})`
    );
  }

  return json;
}
