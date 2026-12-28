import React, { useState } from 'react';
import { ArrowLeft, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { BRAND_NAME, DEFAULT_TENANT_ID } from '../../config/tenant';
import { useFirebase } from '../../contexts/FirebaseContext';
import { isAdminDomain } from '../../utils/domainRouting';

interface AdminRouteGuardProps {
  onBackToStore: () => void;
  children: React.ReactNode;
}

export const AdminRouteGuard: React.FC<AdminRouteGuardProps> = ({
  onBackToStore,
  children,
}) => {
  const { authReady, user, canAccessAdmin, tenantId, approvalStatus, signInWithGoogle, signOutUser } =
    useFirebase();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const onAdminSubdomain = isAdminDomain();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0b0c10] text-zinc-100 flex items-center justify-center px-6">
        <div className="text-sm text-zinc-400">Verificando sesión {BRAND_NAME}...</div>
      </div>
    );
  }

  if (user && canAccessAdmin && user.emailVerified && approvalStatus === 'aprobado') {
    return <>{children}</>;
  }

  const handleLogin = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch {
      setErrorMsg('No se pudo completar el inicio de sesión con Google.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#0b0c10] text-zinc-900 dark:text-zinc-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-teal-500/30 bg-teal-500/15">
            {user ? (
              <ShieldAlert className="h-5 w-5 text-amber-500" aria-hidden="true" />
            ) : (
              <Lock className="h-5 w-5 text-teal-500" aria-hidden="true" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-extrabold">
              {BRAND_NAME} Ops · Acceso Interno
            </h1>
            <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] font-mono">
              tenant: {DEFAULT_TENANT_ID}
            </p>
          </div>
        </div>

        {!user ? (
          <div className="space-y-4">
            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              Inicia sesión con tu cuenta corporativa verificada para acceder a la consola operativa de dark stores y flota.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleLogin()}
              className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-orange-500 hover:bg-orange-400 px-4 text-sm font-bold text-white transition cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Conectando...' : 'Continuar con Google'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-amber-600 dark:text-amber-300 leading-relaxed">
              La cuenta <strong>{user.email}</strong> no tiene acceso aprobado para el tenant{' '}
              <code>{DEFAULT_TENANT_ID}</code>
              {tenantId && tenantId !== DEFAULT_TENANT_ID ? ` (tenant actual: ${tenantId})` : ''}.
            </p>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-white/15 px-4 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Cambiar cuenta</span>
            </button>
          </div>
        )}

        {errorMsg && <p className="text-xs text-rose-500">{errorMsg}</p>}

        {!onAdminSubdomain && (
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver a la tienda {BRAND_NAME}</span>
          </button>
        )}
      </div>
    </div>
  );
};
