import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { BRAND_NAME, DEFAULT_TENANT_ID } from '../../config/tenant';
import { useFirebase } from '../../contexts/FirebaseContext';
import { evaluateStrictAdminPolicy } from '../../utils/strictAuthPolicy';

interface PanelAuthGateProps {
  onBackToAdmin: () => void;
  onBackToStore: () => void;
  children: React.ReactNode;
}

export const PanelAuthGate: React.FC<PanelAuthGateProps> = ({
  onBackToAdmin,
  onBackToStore,
  children,
}) => {
  const {
    authReady,
    user,
    role,
    tenantId,
    authTimeEpochSec,
    signInWithGoogle,
    reauthenticateWithGoogle,
    signOutUser,
  } = useFirebase();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0b0c10] text-zinc-100 flex items-center justify-center px-6">
        <div className="text-sm text-zinc-400">Validando política estricta {BRAND_NAME}...</div>
      </div>
    );
  }

  const policy = evaluateStrictAdminPolicy({
    authenticated: Boolean(user),
    emailVerified: Boolean(user?.emailVerified),
    tenantId,
    role,
    authTimeEpochSec,
  });

  if (policy.allowed) {
    return <>{children}</>;
  }

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await fn();
    } catch {
      setErrorMsg('No se pudo completar la autenticación con Google.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#0b0c10] text-zinc-900 dark:text-zinc-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] p-6 sm:p-8 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-orange-500/30 bg-orange-500/15">
            {policy.code === 'REAUTH_REQUIRED' ? (
              <KeyRound className="h-5 w-5 text-amber-500" />
            ) : policy.code === 'UNAUTHENTICATED' ? (
              <Lock className="h-5 w-5 text-orange-500" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-rose-500" />
            )}
          </div>
          <div>
            <h1 className="text-lg font-extrabold">Panel de Gobernanza · {BRAND_NAME}</h1>
            <p className="text-xs font-mono text-zinc-500">
              {policy.code} · {DEFAULT_TENANT_ID}
            </p>
          </div>
        </div>

        <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
          {policy.message}
        </p>

        {policy.code === 'UNAUTHENTICATED' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction(signInWithGoogle)}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-orange-500 hover:bg-orange-400 px-4 text-sm font-bold text-white cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Conectando...' : 'Iniciar sesión Superadmin con Google'}
          </button>
        )}

        {policy.code === 'REAUTH_REQUIRED' && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction(reauthenticateWithGoogle)}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 px-4 text-sm font-bold text-zinc-950 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Reautenticar sesión con Google</span>
          </button>
        )}

        {user && policy.code !== 'REAUTH_REQUIRED' && (
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 dark:border-white/15 px-4 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Cambiar de cuenta</span>
          </button>
        )}

        {errorMsg && <p className="text-xs text-rose-500">{errorMsg}</p>}

        <div className="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-white/10 text-xs">
          <button
            type="button"
            onClick={onBackToAdmin}
            className="inline-flex items-center gap-1 font-semibold text-teal-600 dark:text-[#30e9d4] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Ir a Ops</span>
          </button>
          <button
            type="button"
            onClick={onBackToStore}
            className="font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            Volver a tienda
          </button>
        </div>
      </div>
    </div>
  );
};
