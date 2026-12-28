import { PREVIEW_PUBLIC_URL, PRIMARY_DOMAIN } from '../config/tenant';

export type AppSurface = 'storefront' | 'admin' | 'panel';

const ADMIN_HOSTS = new Set([
  `admin.${PRIMARY_DOMAIN}`,
  `www.admin.${PRIMARY_DOMAIN}`,
  'admin.localhost',
  'admin.127.0.0.1',
]);

const PANEL_HOSTS = new Set([
  `panel.${PRIMARY_DOMAIN}`,
  `www.panel.${PRIMARY_DOMAIN}`,
  'panel.localhost',
]);

const STORE_HOSTS = new Set([
  PRIMARY_DOMAIN,
  `www.${PRIMARY_DOMAIN}`,
  'localhost',
  '127.0.0.1',
]);

function normalizeHost(hostname?: string): string {
  if (!hostname) return '';
  return hostname.trim().toLowerCase().replace(/:\d+$/, '');
}

export function isPreviewHostname(hostname?: string): boolean {
  const host = normalizeHost(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  );
  if (!host) return false;
  return (
    host.endsWith('.run.app') &&
    (host.startsWith('ais-dev-') || host.startsWith('ais-pre-'))
  );
}

export function isAdminDomain(hostname?: string): boolean {
  const host = normalizeHost(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  );
  return ADMIN_HOSTS.has(host);
}

export function isPanelDomain(hostname?: string): boolean {
  const host = normalizeHost(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  );
  return PANEL_HOSTS.has(host);
}

export function isStoreDomain(hostname?: string): boolean {
  const host = normalizeHost(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  );
  return STORE_HOSTS.has(host);
}

export function getStoreBaseUrl(hostname?: string): string {
  const host = normalizeHost(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  );
  if (isPreviewHostname(host)) {
    return typeof window !== 'undefined' ? window.location.origin : PREVIEW_PUBLIC_URL;
  }
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost')) {
    return 'http://localhost:3000';
  }
  return `https://${PRIMARY_DOMAIN}`;
}

export function getAdminBaseUrl(hostname?: string): string {
  const host = normalizeHost(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  );
  if (isPreviewHostname(host)) {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : PREVIEW_PUBLIC_URL;
    return `${origin}/#admin`;
  }
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost')) {
    return 'http://admin.localhost:3000';
  }
  return `https://admin.${PRIMARY_DOMAIN}`;
}

export function getPanelBaseUrl(hostname?: string): string {
  const host = normalizeHost(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  );
  if (isPreviewHostname(host)) {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : PREVIEW_PUBLIC_URL;
    return `${origin}/#panel`;
  }
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost')) {
    return 'http://panel.localhost:3000';
  }
  return `https://panel.${PRIMARY_DOMAIN}`;
}

export function resolveAppViewFromHash(
  hash?: string,
  hostname?: string
): AppSurface {
  const host = normalizeHost(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  );
  const rawHash = (
    hash ?? (typeof window !== 'undefined' ? window.location.hash : '')
  )
    .trim()
    .toLowerCase();

  if (isPanelDomain(host)) return 'panel';
  if (isAdminDomain(host)) return 'admin';

  // Block #admin and #panel directly on public storefront domain
  if (host === PRIMARY_DOMAIN || host === `www.${PRIMARY_DOMAIN}`) {
    return 'storefront';
  }

  // Allow hash switching in AI Studio preview and localhost dev
  if (isPreviewHostname(host) || host === 'localhost' || host === '127.0.0.1') {
    if (
      rawHash === '#panel' ||
      rawHash.startsWith('#panel/') ||
      rawHash === '#proyectos' ||
      rawHash === '#permisos' ||
      rawHash === '#versiones' ||
      rawHash === '#servidor'
    ) {
      return 'panel';
    }
    if (rawHash === '#admin' || rawHash.startsWith('#admin/')) {
      return 'admin';
    }
  }

  return 'storefront';
}

export function redirectIfAppSubdomain(hostname?: string, hash?: string): string | null {
  const host = normalizeHost(
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  );

  // Never redirect out of AI Studio preview environments
  if (isPreviewHostname(host)) return null;

  const rawHash = (hash ?? '').trim().toLowerCase();
  if (host === PRIMARY_DOMAIN || host === `www.${PRIMARY_DOMAIN}`) {
    if (rawHash === '#admin' || rawHash.startsWith('#admin/')) {
      return `https://${PRIMARY_DOMAIN}/`;
    }
    if (rawHash === '#panel' || rawHash.startsWith('#panel/')) {
      return `https://${PRIMARY_DOMAIN}/`;
    }
  }
  return null;
}

export function getPanelSectionFromHash(
  hash?: string
): 'proyectos' | 'permisos' | 'versiones' | 'servidor' {
  const raw = (hash ?? (typeof window !== 'undefined' ? window.location.hash : ''))
    .trim()
    .toLowerCase();
  if (raw.includes('permisos')) return 'permisos';
  if (raw.includes('versiones')) return 'versiones';
  if (raw.includes('servidor')) return 'servidor';
  return 'proyectos';
}
