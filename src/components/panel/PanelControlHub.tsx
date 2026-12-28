import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  FolderKanban,
  Moon,
  Server,
  Shield,
  Store,
  Sun,
  Tag,
} from 'lucide-react';
import { BRAND_NAME, DEFAULT_TENANT_ID, STORAGE_KEYS } from '../../config/tenant';
import { getPanelSectionFromHash } from '../../utils/domainRouting';
import { PanelAuthGate } from './PanelAuthGate';
import { PanelPriorityBoard } from './PanelPriorityBoard';
import { PermissionsTab } from './PermissionsTab';
import { ServerDiagnosticsTab } from './ServerDiagnosticsTab';
import { VersionControlTab } from './VersionControlTab';

export type PanelSectionId = 'proyectos' | 'permisos' | 'versiones' | 'servidor';

const SECTIONS: {
  id: PanelSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'proyectos', label: 'Proyectos', icon: FolderKanban },
  { id: 'permisos', label: 'Permisos RBAC', icon: Shield },
  { id: 'versiones', label: 'Versiones', icon: Tag },
  { id: 'servidor', label: 'Servidor', icon: Server },
];

interface PanelControlHubProps {
  initialSection?: PanelSectionId;
  onBackToAdmin: () => void;
  onBackToStore: () => void;
}

export const PanelControlHub: React.FC<PanelControlHubProps> = ({
  initialSection,
  onBackToAdmin,
  onBackToStore,
}) => {
  const [section, setSection] = useState<PanelSectionId>(
    () => initialSection ?? getPanelSectionFromHash()
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEYS.panelTheme) === 'light'
        ? 'light'
        : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    if (initialSection) {
      setSection(initialSection);
    }
  }, [initialSection]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(STORAGE_KEYS.panelTheme, theme);
    } catch {
      // ignore quota errors
    }
  }, [theme]);

  const selectSection = (next: PanelSectionId) => {
    setSection(next);
    window.location.hash = `#panel/${next}`;
  };

  return (
    <PanelAuthGate onBackToAdmin={onBackToAdmin} onBackToStore={onBackToStore}>
      <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-[#0b0c10] dark:text-[#f4f4f5] flex flex-col">
        <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-white/10 bg-white/95 dark:bg-[#0f0f10]/95 backdrop-blur-xl px-4 sm:px-6">
          <div className="mx-auto max-w-7xl flex h-14 items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="text-sm font-black tracking-tight shrink-0">
                {BRAND_NAME} <span className="text-orange-500">Panel</span>
              </div>
              <span className="hidden sm:inline font-mono text-[10px] text-zinc-500 border border-zinc-200 dark:border-white/10 rounded-md px-2 py-0.5">
                {DEFAULT_TENANT_ID}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                aria-label="Cambiar tema claro u oscuro"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={onBackToAdmin}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-white/10 px-3 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Ops</span>
              </button>
              <button
                type="button"
                onClick={onBackToStore}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-white/10 px-3 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <Store className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Tienda</span>
              </button>
            </div>
          </div>

          <nav className="mx-auto max-w-7xl flex gap-1 overflow-x-auto pb-2.5 pt-1">
            {SECTIONS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSection(item.id)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-orange-500/15 text-orange-600 dark:text-orange-300'
                      : 'text-zinc-600 dark:text-[#a0a0a7] hover:bg-zinc-100 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {section === 'proyectos' && <PanelPriorityBoard />}
          {section === 'permisos' && <PermissionsTab />}
          {section === 'versiones' && <VersionControlTab />}
          {section === 'servidor' && <ServerDiagnosticsTab />}
        </main>
      </div>
    </PanelAuthGate>
  );
};
