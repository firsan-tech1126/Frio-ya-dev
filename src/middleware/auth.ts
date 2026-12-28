import type { NextFunction, Request, Response } from 'express';
import { DEFAULT_TENANT_ID } from '../config/tenant.ts';

export type AppCheckEnforcement = 'off' | 'log' | 'enforce';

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

export interface BearerCheckResult {
  hasToken: boolean;
  tenantId: string;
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

export function requireAdminIamConfigured(_req: Request, res: Response): void {
  res.status(501).json({
    error:
      'La gestión server-side de usuarios y Custom Claims requiere confirmar propiedad del proyecto Firebase y roles IAM antes de habilitar firebase-admin.',
    code: 'ADMIN_IAM_PENDING_CONFIRMATION',
    tenantId: DEFAULT_TENANT_ID,
  });
}
