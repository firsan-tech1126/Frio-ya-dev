import React, { useState } from 'react';
import { Plus, RefreshCw, Tag } from 'lucide-react';
import { BRAND_NAME, STORAGE_KEYS } from '../../config/tenant';

interface ReleaseEntry {
  version: string;
  date: string;
  channel: 'estable' | 'preview';
  notes: string;
}

const DEFAULT_RELEASES: ReleaseEntry[] = [
  {
    version: '1.2.0',
    date: '2026-12-28',
    channel: 'preview',
    notes: 'Arquitectura multisite admin + panel Q-Commerce, Shell dual-theme y RBAC 5 roles.',
  },
  {
    version: '1.1.0',
    date: '2026-12-27',
    channel: 'estable',
    notes: 'Integración Firestore, corrección de carreras en carrito y logo centrado en header.',
  },
  {
    version: '1.0.0',
    date: '2026-12-20',
    channel: 'estable',
    notes: 'Lanzamiento storefront PWA FrioYa para Barranquilla Norte y Riomar.',
  },
];

function loadReleases(): ReleaseEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.versionRegistry);
    if (!raw) return DEFAULT_RELEASES;
    const parsed = JSON.parse(raw) as ReleaseEntry[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_RELEASES;
  } catch {
    return DEFAULT_RELEASES;
  }
}

export const VersionControlTab: React.FC = () => {
  const [releases, setReleases] = useState<ReleaseEntry[]>(() => loadReleases());
  const [newVersion, setNewVersion] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [swStatus, setSwStatus] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVersion.trim() || !newNotes.trim()) return;
    const next: ReleaseEntry[] = [
      {
        version: newVersion.trim(),
        date: new Date().toISOString().slice(0, 10),
        channel: 'preview',
        notes: newNotes.trim(),
      },
      ...releases,
    ];
    setReleases(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.versionRegistry, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
    setNewVersion('');
    setNewNotes('');
  };

  const triggerSwUpdate = async () => {
    if (!('serviceWorker' in navigator)) {
      setSwStatus('Este navegador no soporta Service Workers.');
      return;
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        setSwStatus('No hay Service Worker activo en esta sesión de desarrollo.');
        return;
      }
      await reg.update();
      setSwStatus('Búsqueda de actualización PWA completada.');
    } catch {
      setSwStatus('No se pudo verificar la actualización del Service Worker.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">Versiones PWA & Despliegue</h1>
          <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
            Registro semver de {BRAND_NAME} y comprobación de Service Worker.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void triggerSwUpdate()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3 text-xs font-bold text-teal-700 dark:text-[#30e9d4] cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Buscar actualización PWA</span>
        </button>
      </div>

      {swStatus && (
        <div className="rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] px-4 py-2.5 text-xs">
          {swStatus}
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 flex flex-col sm:flex-row gap-2.5"
      >
        <input
          value={newVersion}
          onChange={(e) => setNewVersion(e.target.value)}
          placeholder="Ej. 1.2.1"
          required
          className="sm:w-32 min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs font-mono"
        />
        <input
          value={newNotes}
          onChange={(e) => setNewNotes(e.target.value)}
          placeholder="Notas de la versión..."
          required
          className="flex-1 min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
        />
        <button
          type="submit"
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 text-xs font-bold text-white cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Registrar</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {releases.map((rel) => (
          <div
            key={`${rel.version}-${rel.date}`}
            className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 flex flex-wrap items-start justify-between gap-2"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Tag className="h-3.5 w-3.5 text-cyan-500" />
                <span className="font-mono text-sm font-black">v{rel.version}</span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                    rel.channel === 'estable'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  }`}
                >
                  {rel.channel}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300">{rel.notes}</p>
            </div>
            <span className="text-[11px] font-mono text-zinc-500">{rel.date}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
