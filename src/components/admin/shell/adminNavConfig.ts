import {
  BarChart3,
  Boxes,
  ClipboardList,
  Compass,
  FolderKanban,
  Headphones,
  Home,
  Image,
  LayoutGrid,
  ScrollText,
  Server,
  Shield,
  Tag,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { canRoleAccessTab, type AdminRole, type AdminTabId } from '../../../utils/rbac';

export type AdminNavAreaId = 'operaciones' | 'catalogo' | 'comercial' | 'plataforma';

export interface AdminNavItem {
  id: AdminTabId;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  area: AdminNavAreaId;
  accentClass: string;
  externalPanelHash?: 'proyectos' | 'permisos' | 'versiones' | 'servidor';
}

export interface AdminNavArea {
  id: AdminNavAreaId;
  label: string;
  items: AdminNavItem[];
}

export const CONTEXT_LIST_TABS: AdminTabId[] = [
  'orders',
  'inventory',
  'dispatch',
  'crm',
];

export const ADMIN_NAV_AREAS: AdminNavArea[] = [
  {
    id: 'operaciones',
    label: 'Operaciones',
    items: [
      {
        id: 'home',
        label: 'Inicio Operativo',
        shortLabel: 'Inicio',
        icon: Home,
        area: 'operaciones',
        accentClass: 'text-teal-500 dark:text-[#30e9d4]',
      },
      {
        id: 'orders',
        label: 'Pedidos & KDS',
        shortLabel: 'Pedidos',
        icon: ClipboardList,
        area: 'operaciones',
        accentClass: 'text-orange-500',
      },
      {
        id: 'dispatch',
        label: 'Despachos & Riders',
        shortLabel: 'Despacho',
        icon: Compass,
        area: 'operaciones',
        accentClass: 'text-cyan-500',
      },
    ],
  },
  {
    id: 'catalogo',
    label: 'Catálogo',
    items: [
      {
        id: 'inventory',
        label: 'Inventario & Hubs',
        shortLabel: 'Inventario',
        icon: Boxes,
        area: 'catalogo',
        accentClass: 'text-emerald-500',
      },
      {
        id: 'kardex',
        label: 'Kardex & Retornables',
        shortLabel: 'Kardex',
        icon: ScrollText,
        area: 'catalogo',
        accentClass: 'text-teal-500',
      },
      {
        id: 'visual_content',
        label: 'Contenido Visual',
        shortLabel: 'Fotos',
        icon: Image,
        area: 'catalogo',
        accentClass: 'text-pink-500',
      },
    ],
  },
  {
    id: 'comercial',
    label: 'Comercial',
    items: [
      {
        id: 'crm',
        label: 'CRM Clientes',
        shortLabel: 'Clientes',
        icon: Users,
        area: 'comercial',
        accentClass: 'text-sky-500',
      },
      {
        id: 'support_microservice',
        label: 'Soporte CX',
        shortLabel: 'Soporte',
        icon: Headphones,
        area: 'comercial',
        accentClass: 'text-amber-500',
      },
      {
        id: 'analytics',
        label: 'Analítica Q-Commerce',
        shortLabel: 'Analítica',
        icon: BarChart3,
        area: 'comercial',
        accentClass: 'text-violet-500',
      },
    ],
  },
  {
    id: 'plataforma',
    label: 'Plataforma',
    items: [
      {
        id: 'panel_priority',
        label: 'Proyectos & Matriz',
        shortLabel: 'Proyectos',
        icon: FolderKanban,
        area: 'plataforma',
        accentClass: 'text-orange-500',
        externalPanelHash: 'proyectos',
      },
      {
        id: 'panel_permissions',
        label: 'Permisos RBAC',
        shortLabel: 'Permisos',
        icon: Shield,
        area: 'plataforma',
        accentClass: 'text-emerald-500',
        externalPanelHash: 'permisos',
      },
      {
        id: 'panel_version',
        label: 'Versiones PWA',
        shortLabel: 'Versiones',
        icon: Tag,
        area: 'plataforma',
        accentClass: 'text-cyan-500',
        externalPanelHash: 'versiones',
      },
      {
        id: 'panel_server_health',
        label: 'Salud Servidor',
        shortLabel: 'Servidor',
        icon: Server,
        area: 'plataforma',
        accentClass: 'text-rose-500',
        externalPanelHash: 'servidor',
      },
    ],
  },
];

export const BOTTOM_NAV_IDS: AdminTabId[] = ['home', 'orders', 'inventory', 'crm'];
export const MORE_NAV_ICON = LayoutGrid;

export function canViewNavItem(role: AdminRole, item: AdminNavItem): boolean {
  return canRoleAccessTab(role, item.id);
}

export function canAccessTab(role: AdminRole, tabId: AdminTabId): boolean {
  return canRoleAccessTab(role, tabId);
}

export function getVisibleNavAreas(role: AdminRole): AdminNavArea[] {
  return ADMIN_NAV_AREAS.map((area) => ({
    ...area,
    items: area.items.filter((item) => canViewNavItem(role, item)),
  })).filter((area) => area.items.length > 0);
}
