import { DEFAULT_TENANT_ID } from '../config/tenant';

export type AdminRole =
  | 'admin'
  | 'admin_ops'
  | 'gestor_comercial'
  | 'conductor_flota'
  | 'soporte';

export type ApprovalStatus = 'aprobado' | 'pendiente' | 'suspendido';

export type AdminTabId =
  | 'home'
  | 'orders'
  | 'dispatch'
  | 'inventory'
  | 'kardex'
  | 'visual_content'
  | 'crm'
  | 'support_microservice'
  | 'analytics'
  | 'panel_priority'
  | 'panel_permissions'
  | 'panel_version'
  | 'panel_server_health';

export interface RoleMeta {
  id: AdminRole;
  label: string;
  shortLabel: string;
  description: string;
  allowedTabs: AdminTabId[];
  canAccessPanel: boolean;
}

export const ROLE_META: Record<AdminRole, RoleMeta> = {
  admin: {
    id: 'admin',
    label: 'Superadmin',
    shortLabel: 'Admin',
    description: 'Control total de operaciones FrioYa y gobernanza de plataforma.',
    allowedTabs: [
      'home',
      'orders',
      'dispatch',
      'inventory',
      'kardex',
      'visual_content',
      'crm',
      'support_microservice',
      'analytics',
      'panel_priority',
      'panel_permissions',
      'panel_version',
      'panel_server_health',
    ],
    canAccessPanel: true,
  },
  admin_ops: {
    id: 'admin_ops',
    label: 'Dark Store Manager',
    shortLabel: 'Ops Hub',
    description: 'Pedidos, picking, despacho, inventario por hub, kardex, CRM, soporte y analítica.',
    allowedTabs: [
      'home',
      'orders',
      'dispatch',
      'inventory',
      'kardex',
      'visual_content',
      'crm',
      'support_microservice',
      'analytics',
    ],
    canAccessPanel: false,
  },
  gestor_comercial: {
    id: 'gestor_comercial',
    label: 'Comercial & Promos',
    shortLabel: 'Comercial',
    description: 'Combos, precios dinámicos, catálogo, fotos, CRM, analítica y proyectos.',
    allowedTabs: [
      'home',
      'orders',
      'inventory',
      'visual_content',
      'crm',
      'analytics',
      'panel_priority',
    ],
    canAccessPanel: false,
  },
  conductor_flota: {
    id: 'conductor_flota',
    label: 'Rider / Flota',
    shortLabel: 'Rider',
    description: 'Despachos asignados, rutas cortas, entrega y recolección de retornables.',
    allowedTabs: ['home', 'dispatch'],
    canAccessPanel: false,
  },
  soporte: {
    id: 'soporte',
    label: 'Soporte CX',
    shortLabel: 'CX',
    description: 'Pedidos, CRM e incidencias de entrega, SLA y temperatura.',
    allowedTabs: ['home', 'orders', 'crm', 'support_microservice'],
    canAccessPanel: false,
  },
};

export interface AuthClaims {
  role?: AdminRole | null;
  tenantId?: string | null;
  hubIds?: string[];
  emailVerified?: boolean;
  approvalStatus?: ApprovalStatus;
}

export function hasTenantAccess(claims: AuthClaims): boolean {
  return claims.tenantId === DEFAULT_TENANT_ID;
}

export function canAccessAdmin(claims: AuthClaims): boolean {
  if (!claims.emailVerified) return false;
  if (!hasTenantAccess(claims)) return false;
  if (claims.approvalStatus !== 'aprobado') return false;
  return Boolean(claims.role && claims.role in ROLE_META);
}

export function canAccessPanel(claims: AuthClaims): boolean {
  return canAccessAdmin(claims) && claims.role === 'admin';
}

export function canRoleAccessTab(role: AdminRole, tab: AdminTabId): boolean {
  return ROLE_META[role]?.allowedTabs.includes(tab) ?? false;
}

export const HUB_LIST = [
  { id: 'hub-alto-prado', name: 'Hub Alto Prado', address: 'Cra. 51B # 79-110', radiusKm: 3.5 },
  { id: 'hub-buenavista', name: 'Hub Buenavista', address: 'Cra. 53 # 98-20', radiusKm: 4.0 },
  { id: 'hub-riomar', name: 'Hub Riomar', address: 'Calle 85 # 49C-18', radiusKm: 3.0 },
] as const;
