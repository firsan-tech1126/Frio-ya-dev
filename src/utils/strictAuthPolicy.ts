import { DEFAULT_TENANT_ID } from '../config/tenant';

export interface StrictAuthContext {
  authenticated: boolean;
  emailVerified: boolean;
  tenantId?: string | null;
  role?: string | null;
  authTimeEpochSec?: number | null;
  mfaEnrolled?: boolean;
  nowEpochSec?: number;
  requireMfa?: boolean;
  maxSessionAgeSec?: number;
}

export type StrictAuthFailureCode =
  | 'UNAUTHENTICATED'
  | 'EMAIL_NOT_VERIFIED'
  | 'TENANT_MISMATCH'
  | 'FORBIDDEN_ROLE'
  | 'REAUTH_REQUIRED'
  | 'MFA_REQUIRED';

export interface StrictAuthResult {
  allowed: boolean;
  code?: StrictAuthFailureCode;
  message?: string;
}

export const DEFAULT_MAX_ADMIN_SESSION_AGE_SEC = 12 * 60 * 60; // 12h

export function evaluateStrictAdminPolicy(ctx: StrictAuthContext): StrictAuthResult {
  if (!ctx.authenticated) {
    return {
      allowed: false,
      code: 'UNAUTHENTICATED',
      message: 'Debes iniciar sesión con tu cuenta corporativa autorizada.',
    };
  }
  if (!ctx.emailVerified) {
    return {
      allowed: false,
      code: 'EMAIL_NOT_VERIFIED',
      message: 'Tu correo electrónico debe estar verificado para continuar.',
    };
  }
  if (ctx.tenantId !== DEFAULT_TENANT_ID) {
    return {
      allowed: false,
      code: 'TENANT_MISMATCH',
      message: `Esta cuenta no pertenece al tenant aislado ${DEFAULT_TENANT_ID}.`,
    };
  }
  if (ctx.role !== 'admin') {
    return {
      allowed: false,
      code: 'FORBIDDEN_ROLE',
      message: 'Se requiere rol Superadmin (admin) para acceder a este centro de gobernanza.',
    };
  }

  const maxAge = ctx.maxSessionAgeSec ?? DEFAULT_MAX_ADMIN_SESSION_AGE_SEC;
  const now = ctx.nowEpochSec ?? Math.floor(Date.now() / 1000);
  if (typeof ctx.authTimeEpochSec === 'number' && now - ctx.authTimeEpochSec > maxAge) {
    return {
      allowed: false,
      code: 'REAUTH_REQUIRED',
      message: 'Por seguridad, reautentica tu sesión con Google para acciones críticas.',
    };
  }

  if (ctx.requireMfa && !ctx.mfaEnrolled) {
    return {
      allowed: false,
      code: 'MFA_REQUIRED',
      message: 'Esta operación requiere autenticación multifactor (MFA) activa.',
    };
  }

  return { allowed: true };
}
