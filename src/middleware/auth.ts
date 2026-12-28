import type { NextFunction, Request, Response } from 'express';
import { DEFAULT_TENANT_ID } from '../config/tenant.ts';
import { getAdminAuth } from '../server/firebaseAdmin.ts';

export type AppCheckEnforcement = 'off' | 'log' | 'enforce';

const BOOTSTRAP_ADMIN_EMAIL = 'ca.rosania.cto@firsan.co';
const DEFAULT_MAX_ADMIN_SESSION_AGE_SEC = 12 * 60 * 60; // 12h
export const IDEMPOTENCY_KEY_TTL_MS = 24 * 60 * 60 * 1000; // 24h TTL for payment webhooks

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function createRateLimiter(options: { windowMs: number; max: number }) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }
    if (bucket.count >= options.max) {
      res.status(429).json({
        error: 'Demasiadas solicitudes. Intenta nuevamente en unos segundos.',
        code: 'RATE_LIMITED',
      });
      return;
    }
    bucket.count += 1;
    next();
  };
}

export function getAppCheckMode(): AppCheckEnforcement {
  const raw = (process.env.APP_CHECK_ENFORCEMENT ?? 'off').trim().toLowerCase();
  if (raw === 'enforce' || raw === 'log') return raw;
  return 'off';
}

export function requireAppCheck(req: Request, res: Response, next: NextFunction): void {
  const mode = getAppCheckMode();
  if (mode === 'off') {
    next();
    return;
  }
  const token = req.header('X-Firebase-AppCheck');
  if (!token) {
    if (mode === 'log') {
      console.warn(`[AppCheck:log] Missing token on ${req.method} ${req.path}`);
      next();
      return;
    }
    res.status(401).json({
      error: 'App Check requerido para acceder a este recurso.',
      code: 'APP_CHECK_MISSING',
    });
    return;
  }
  next();
}

export function requireBearerHeader(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.header('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ') || authHeader.slice(7).trim().length < 20) {
    res.status(401).json({
      error: 'Sesión requerida (Bearer token ausente o inválido).',
      code: 'UNAUTHENTICATED',
    });
    return;
  }
  res.locals.tenantId = DEFAULT_TENANT_ID;
  next();
}

function isIamOrCredentialError(err: unknown): boolean {
  const msg = String((err as { message?: string; code?: string })?.message ?? err);
  const code = String((err as { code?: string })?.code ?? '');
  return (
    code === 'app/invalid-credential' ||
    code === 'auth/insufficient-permission' ||
    /PERMISSION_DENIED|Could not load the default credentials|insufficient authentication scopes|missing.*permission/i.test(
      msg
    )
  );
}

/**
 * Zero-Trust strict admin gate backed by firebase-admin verifyIdToken(token, true).
 * Fails closed (401/403/503) if tokens are revoked, unverified, wrong tenant,
 * non-admin role, stale session, or if runtime IAM credentials are unavailable.
 */
export async function requireStrictAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const requestedTenant = req.header('X-FrioYa-Tenant')?.trim();
  if (requestedTenant && requestedTenant !== DEFAULT_TENANT_ID) {
    res.status(403).json({
      error: `Acceso denegado: tenant inválido (${requestedTenant}).`,
      code: 'TENANT_MISMATCH',
    });
    return;
  }

  const authHeader = req.header('Authorization') ?? '';
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken || idToken.length < 20) {
    res.status(401).json({
      error: 'Autenticación administrativa requerida (Bearer token ausente).',
      code: 'UNAUTHENTICATED',
    });
    return;
  }

  const adminAuth = getAdminAuth();
  if (!adminAuth) {
    res.status(503).json({
      error: 'Firebase Admin SDK no está disponible en este entorno (fail-closed).',
      code: 'ADMIN_UNAVAILABLE',
    });
    return;
  }

  try {
    // Check revocation (requires roles/firebaseauth.viewer or roles/firebaseauth.admin)
    const decoded = await adminAuth.verifyIdToken(idToken, true);

    if (!decoded.email_verified) {
      res.status(403).json({
        error: 'El correo electrónico debe estar verificado.',
        code: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    const claimTenant = typeof decoded.tenantId === 'string' ? decoded.tenantId : null;
    const claimRole = typeof decoded.role === 'string' ? decoded.role : null;
    const isBootstrapAdmin = decoded.email === BOOTSTRAP_ADMIN_EMAIL;

    if (!isBootstrapAdmin && claimTenant !== DEFAULT_TENANT_ID) {
      res.status(403).json({
        error: `La cuenta no pertenece al tenant ${DEFAULT_TENANT_ID}.`,
        code: 'TENANT_MISMATCH',
      });
      return;
    }

    if (!isBootstrapAdmin && claimRole !== 'admin') {
      res.status(403).json({
        error: 'Se requiere rol admin para esta operación.',
        code: 'FORBIDDEN_ROLE',
      });
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      typeof decoded.auth_time === 'number' &&
      nowSec - decoded.auth_time > DEFAULT_MAX_ADMIN_SESSION_AGE_SEC
    ) {
      res.status(401).json({
        error: 'Sesión administrativa expirada. Reautentica con Google.',
        code: 'REAUTH_REQUIRED',
      });
      return;
    }

    if (process.env.ADMIN_REQUIRE_MFA === 'true') {
      const signInSecondFactor = (decoded.firebase as { sign_in_second_factor?: string } | undefined)
        ?.sign_in_second_factor;
      if (!signInSecondFactor) {
        res.status(403).json({
          error: 'Se requiere autenticación multifactor (MFA) activa.',
          code: 'MFA_REQUIRED',
        });
        return;
      }
    }

    res.locals.adminUser = {
      uid: decoded.uid,
      email: decoded.email ?? null,
      role: isBootstrapAdmin ? 'admin' : claimRole,
      tenantId: DEFAULT_TENANT_ID,
    };
    res.locals.tenantId = DEFAULT_TENANT_ID;
    next();
  } catch (err: unknown) {
    if (isIamOrCredentialError(err)) {
      res.status(503).json({
        error:
          'Permisos IAM de Firebase Admin no disponibles en runtime (fail-closed). Verifica roles de la cuenta de servicio.',
        code: 'ADMIN_IAM_UNAVAILABLE',
      });
      return;
    }
    const code = String((err as { code?: string })?.code ?? '');
    if (code === 'auth/id-token-revoked' || code === 'auth/id-token-expired') {
      res.status(401).json({
        error: 'Token expirado o revocado. Inicia sesión nuevamente.',
        code: 'TOKEN_REVOKED_OR_EXPIRED',
      });
      return;
    }
    res.status(401).json({
      error: 'Token inválido o no verificable.',
      code: 'INVALID_TOKEN',
    });
  }
}

export { isIamOrCredentialError };
