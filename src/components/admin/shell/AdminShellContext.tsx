import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../../../config/tenant';
import type { AdminTabId } from '../../../utils/rbac';

export type AdminTheme = 'dark' | 'light';
export type MobilePane = 'list' | 'detail';

interface PersistedShellPrefs {
  sidebarCollapsed: boolean;
  theme: AdminTheme;
}

interface AdminShellContextValue {
  activeTab: AdminTabId;
  setActiveTab: (tab: AdminTabId) => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  mobilePane: MobilePane;
  setMobilePane: (pane: MobilePane) => void;
  moreSheetOpen: boolean;
  setMoreSheetOpen: (open: boolean) => void;
  theme: AdminTheme;
  toggleTheme: () => void;
  selectedItemId: string | null;
  setSelectedItemId: (id: string | null) => void;
}

const AdminShellContext = createContext<AdminShellContextValue | null>(null);

function readShellPrefs(): PersistedShellPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.adminShell);
    if (!raw) return { sidebarCollapsed: false, theme: 'dark' };
    const parsed = JSON.parse(raw) as Partial<PersistedShellPrefs>;
    return {
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      theme: parsed.theme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return { sidebarCollapsed: false, theme: 'dark' };
  }
}

export const AdminShellProvider: React.FC<{
  initialTab?: AdminTabId;
  children: React.ReactNode;
}> = ({ initialTab = 'home', children }) => {
  const [activeTab, setActiveTabState] = useState<AdminTabId>(initialTab);
  const [prefs, setPrefs] = useState<PersistedShellPrefs>(() => readShellPrefs());
  const [mobilePane, setMobilePane] = useState<MobilePane>('detail');
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.adminShell, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs]);

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [prefs.theme]);

  const setActiveTab = useCallback((tab: AdminTabId) => {
    setActiveTabState(tab);
    setSelectedItemId(null);
    setMoreSheetOpen(false);
    setMobilePane(
      tab === 'orders' || tab === 'inventory' || tab === 'dispatch' || tab === 'crm'
        ? 'detail'
        : 'detail'
    );
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const toggleSidebar = useCallback(() => {
    setPrefs((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  return (
    <AdminShellContext.Provider
      value={{
        activeTab,
        setActiveTab,
        sidebarCollapsed: prefs.sidebarCollapsed,
        toggleSidebar,
        mobilePane,
        setMobilePane,
        moreSheetOpen,
        setMoreSheetOpen,
        theme: prefs.theme,
        toggleTheme,
        selectedItemId,
        setSelectedItemId,
      }}
    >
      {children}
    </AdminShellContext.Provider>
  );
};

export function useAdminShell(): AdminShellContextValue {
  const ctx = useContext(AdminShellContext);
  if (!ctx) {
    throw new Error('useAdminShell must be used inside AdminShellProvider');
  }
  return ctx;
}
