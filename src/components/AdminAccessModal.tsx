import React, { useState } from 'react';
import { Lock, LogOut, ShieldCheck, X } from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';

interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthorized: () => void;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  onAuthorized,
}) => {
  const { user, isAdmin, signInWithGoogle, signOutUser } = useFirebase();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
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

  const handleSignOut = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await signOutUser();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="glass-surface-strong relative w-full max-w-sm rounded-3xl border border-white/15 bg-[#12151C]/95 p-6 text-[#f4f4f5] shadow-2xl space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar acceso administrativo"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#a0a0a7] hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#30e9d4]/30 bg-[#14b8a6]/15">
            {isAdmin ? (
              <ShieldCheck className="h-5 w-5 text-[#30e9d4]" aria-hidden="true" />
            ) : (
              <Lock className="h-5 w-5 text-[#a0a0a7]" aria-hidden="true" />
            )}
          </div>
          <div>
            <h2 id="admin-modal-title" className="text-base font-extrabold text-white">
              Panel Administrativo
            </h2>
            <p className="text-xs text-[#a0a0a7]">Acceso exclusivo para operación FrioYa</p>
          </div>
        </div>

        {isAdmin ? (
          <div className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              Sesión verificada como administrador ({user?.email}).
            </p>
            <button
              type="button"
              onClick={onAuthorized}
              className="cta-electric inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-4 text-sm font-bold cursor-pointer"
            >
              Entrar al Panel Tienda
            </button>
          </div>
        ) : user ? (
          <div className="space-y-3">
            <p className="text-xs text-amber-300 leading-relaxed">
              La cuenta <strong>{user.email}</strong> no tiene permisos de administrador.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cambiar cuenta</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-300 leading-relaxed">
              Inicia sesión con tu cuenta Google autorizada para gestionar pedidos, stock y precios en Firestore.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-[#0f0f10] transition hover:bg-slate-200 cursor-pointer disabled:opacity-60"
            >
              <span>{busy ? 'Conectando...' : 'Continuar con Google'}</span>
            </button>
          </div>
        )}

        {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}
      </div>
    </div>
  );
};
