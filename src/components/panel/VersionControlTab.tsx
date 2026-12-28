import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudDownload,
  HardDrive,
  Plus,
  RefreshCw,
  Tag,
} from 'lucide-react';
import { DEFAULT_TENANT_ID, STORAGE_KEYS } from '../../config/tenant';
import { useFirebase } from '../../contexts/FirebaseContext';
import { BUILD_VERSION_INFO } from '../../generated/versionInfo';
import {
  fetchReleasesFromFirestore,
  saveReleaseInFirestore,
} from '../../services/firestoreStore';
import {
  comparePublishedVersion,
  deriveReleaseChannel,
  getChannelLabel,
  makeReleaseId,
  mergeReleaseHistory,
  type AppVersionInfo,
  type ReleaseEntry,
} from '../../utils/versioning';

function loadCachedReleases(): ReleaseEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.versionRegistry);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ReleaseEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCachedReleases(entries: ReleaseEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.versionRegistry, JSON.stringify(entries));
  } catch {
    // ignore storage quota errors
  }
}

export const VersionControlTab: React.FC = () => {
  const { user, isAdmin } = useFirebase();
  const [releases, setReleases] = useState<ReleaseEntry[]>(() =>
    mergeReleaseHistory({
      currentInfo: BUILD_VERSION_INFO,
      localEntries: loadCachedReleases(),
    })
  );
  const [sourceMode, setSourceMode] = useState<'local' | 'firestore'>('local');
  const [newVersion, setNewVersion] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [swStatus, setSwStatus] = useState<string | null>(null);
  const [publishedCheck, setPublishedCheck] = useState<{
    state: 'idle' | 'checking' | 'up_to_date' | 'update' | 'error';
    message: string;
  }>({ state: 'idle', message: '' });

  useEffect(() => {
    let active = true;
    const syncFromFirestore = async () => {
      if (!user) return;
      try {
        const remoteEntries = await fetchReleasesFromFirestore();
        if (!active) return;
        const merged = mergeReleaseHistory({
          currentInfo: BUILD_VERSION_INFO,
          remoteEntries,
          localEntries: loadCachedReleases(),
        });
        setReleases(merged);
        saveCachedReleases(merged);
        setSourceMode('firestore');
      } catch {
        if (!active) return;
        setSourceMode('local');
      }
    };
    void syncFromFirestore();
    return () => {
      active = false;
    };
  }, [user]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVersion.trim() || !newNotes.trim()) return;
    setSaving(true);
    const cleanVersion = newVersion.trim();
    const today = new Date().toISOString().slice(0, 10);
    const actor = user?.email ?? 'admin';

    let savedEntry: ReleaseEntry = {
      id: makeReleaseId(cleanVersion),
      version: cleanVersion,
      channel: deriveReleaseChannel(cleanVersion),
      date: today,
      notes: newNotes.trim(),
      tenantId: DEFAULT_TENANT_ID,
      createdBy: actor,
    };

    try {
      if (isAdmin) {
        savedEntry = await saveReleaseInFirestore({
          version: cleanVersion,
          date: today,
          notes: newNotes.trim(),
          createdBy: actor,
        });
        setSourceMode('firestore');
        setSwStatus(`Nota v${cleanVersion} guardada en Firestore (${DEFAULT_TENANT_ID}).`);
      } else {
        setSwStatus(`Nota v${cleanVersion} guardada en caché local.`);
      }
    } catch {
      setSwStatus(`No se pudo escribir en Firestore; nota v${cleanVersion} guardada localmente.`);
    }

    const merged = mergeReleaseHistory({
      currentInfo: BUILD_VERSION_INFO,
      remoteEntries: sourceMode === 'firestore' ? [savedEntry] : [],
      localEntries: [savedEntry, ...releases],
    });
    setReleases(merged);
    saveCachedReleases(merged);
    setNewVersion('');
    setNewNotes('');
    setSaving(false);
  };

  const checkPublishedVersion = async () => {
    setPublishedCheck({ state: 'checking', message: 'Consultando /version.json sin caché...' });
    try {
      const res = await fetch('/version.json', { cache: 'no-store' });
      if (!res.ok) {
        setPublishedCheck({
          state: 'error',
          message: `HTTP ${res.status} al leer /version.json.`,
        });
        return;
      }
      const remote = (await res.json()) as Partial<AppVersionInfo>;
      if (!remote.version || !remote.buildId) {
        setPublishedCheck({
          state: 'error',
          message: 'El manifiesto /version.json no contiene version o buildId válidos.',
        });
        return;
      }
      const comparison = comparePublishedVersion(BUILD_VERSION_INFO, {
        version: remote.version,
        buildId: remote.buildId,
      });
      if (!comparison.hasUpdate) {
        setPublishedCheck({
          state: 'up_to_date',
          message: `Al día · v${comparison.localVersion} (${comparison.localBuildId})`,
        });
      } else {
        setPublishedCheck({
          state: 'update',
          message: `Nueva compilación detectada (${comparison.reason === 'version_changed' ? 'versión distinta' : 'buildId distinto'}): v${comparison.remoteVersion} · ${comparison.remoteBuildId}`,
        });
      }
    } catch {
      setPublishedCheck({
        state: 'error',
        message: 'Sin conexión para verificar /version.json.',
      });
    }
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
            Fuente única en build (<code>package.json → version.json</code>) · comparación exacta por <code>buildId</code>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={publishedCheck.state === 'checking'}
            onClick={() => void checkPublishedVersion()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 px-3.5 text-xs font-bold text-zinc-950 cursor-pointer disabled:opacity-60"
          >
            <CloudDownload className="h-3.5 w-3.5" />
            <span>Comprobar versión publicada</span>
          </button>
          <button
            type="button"
            onClick={() => void triggerSwUpdate()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] px-3 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Actualizar SW</span>
          </button>
        </div>
      </div>

      {/* Active Build Card */}
      <section className="rounded-2xl border border-teal-500/35 bg-teal-500/5 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xl font-black tracking-tight">
              v{BUILD_VERSION_INFO.version}
            </span>
            <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700 dark:text-amber-300">
              {BUILD_VERSION_INFO.channelLabel}
            </span>
            <span className="rounded-md bg-zinc-200/80 dark:bg-white/10 px-2 py-0.5 text-[10px] font-mono">
              {BUILD_VERSION_INFO.tenantId}
            </span>
          </div>
          <div className="text-xs font-mono text-zinc-600 dark:text-zinc-300">
            buildId: {BUILD_VERSION_INFO.buildId}
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          {sourceMode === 'firestore' ? (
            <>
              <Cloud className="h-4 w-4 text-emerald-500" />
              <span>Historial Firestore</span>
            </>
          ) : (
            <>
              <HardDrive className="h-4 w-4 text-amber-500" />
              <span>Caché local</span>
            </>
          )}
        </div>
      </section>

      {publishedCheck.state !== 'idle' && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-mono flex items-center gap-2 ${
            publishedCheck.state === 'up_to_date'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : publishedCheck.state === 'update'
              ? 'border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-300'
              : 'border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C]'
          }`}
        >
          {publishedCheck.state === 'up_to_date' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{publishedCheck.message}</span>
        </div>
      )}

      {swStatus && (
        <div className="rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] px-4 py-2.5 text-xs">
          {swStatus}
        </div>
      )}

      <form
        onSubmit={(e) => void handleAdd(e)}
        className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 flex flex-col sm:flex-row gap-2.5"
      >
        <input
          value={newVersion}
          onChange={(e) => setNewVersion(e.target.value)}
          placeholder="Ej. 0.0.2-dev"
          required
          className="sm:w-36 min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs font-mono"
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
          disabled={saving}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          <span>{saving ? 'Guardando...' : 'Registrar'}</span>
        </button>
      </form>

      <div className="space-y-2.5">
        {releases.map((rel) => (
          <div
            key={rel.id}
            className={`rounded-2xl border p-4 flex flex-wrap items-start justify-between gap-2 ${
              rel.isCurrent
                ? 'border-teal-500/40 bg-teal-500/5'
                : 'border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C]'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Tag className="h-3.5 w-3.5 text-cyan-500" />
                <span className="font-mono text-sm font-black">v{rel.version}</span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                    rel.channel === 'estable'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : rel.channel === 'desarrollo'
                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  }`}
                >
                  {getChannelLabel(rel.channel)}
                </span>
                {rel.isCurrent && (
                  <span className="rounded-md bg-teal-500/20 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:text-[#30e9d4]">
                    Activa
                  </span>
                )}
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
