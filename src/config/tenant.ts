export const BRAND_NAME = 'FrioYa';
export const BRAND_TAGLINE = 'Licorería y Punto Frío Exprés';
export const PRIMARY_DOMAIN = 'frioya.ai.studio';
export const PREVIEW_PUBLIC_URL =
  'https://ais-pre-smutjxyeizvmgq6hsw7ghu-65680044120.us-east1.run.app';
export const DEFAULT_TENANT_ID = 'frioya-baq';
export const FIREBASE_PROJECT_ID = 'cs-poc-qyqwxhd71bpoh0kmrz1j5ea';
export const STORAGE_PREFIX = 'frioya_';

export const STORAGE_KEYS = {
  storeState: 'frioya_demo_state_v1',
  adminShell: 'frioya_admin_shell_v1',
  adminTheme: 'frioya_admin_theme_v1',
  panelBoard: 'frioya_panel_board_v1',
  panelTheme: 'frioya_panel_theme_v1',
  gpsBuffer: 'frioya_gps_buffer_v1',
  versionRegistry: 'frioya_version_registry_v1',
  staffDirectory: 'frioya_staff_directory_v1',
  kardex: 'frioya_kardex_v1',
  supportTickets: 'frioya_support_tickets_v1',
} as const;

export function buildPrivateStoragePath(
  ownerUid: string,
  orderId: string,
  sha256: string,
  ext: string
): string {
  const cleanExt = ext.replace(/[^a-z0-9]/gi, '').toLowerCase() || 'webp';
  return `r/${DEFAULT_TENANT_ID}/${ownerUid}/${orderId}/${sha256}.${cleanExt}`;
}

export function buildPublicStoragePath(assetPath: string): string {
  const cleaned = assetPath.replace(/^\/+/, '');
  return `p/${DEFAULT_TENANT_ID}/${cleaned}`;
}
