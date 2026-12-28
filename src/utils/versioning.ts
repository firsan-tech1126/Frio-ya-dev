import { DEFAULT_TENANT_ID } from '../config/tenant.ts';

export type AppChannel = 'desarrollo' | 'preview' | 'estable';

export interface AppVersionInfo {
  version: string;
  channel: AppChannel;
  channelLabel: string;
  releaseDate: string;
  buildId: string;
  tenantId: string;
}

export interface ReleaseEntry {
  id: string;
  version: string;
  channel: AppChannel;
  date: string;
  notes: string;
  tenantId: string;
  isCurrent?: boolean;
  createdBy?: string;
}

export interface VersionComparisonResult {
  hasUpdate: boolean;
  reason: 'up_to_date' | 'build_changed' | 'version_changed';
  localVersion: string;
  localBuildId: string;
  remoteVersion: string;
  remoteBuildId: string;
}

export function deriveReleaseChannel(version: string): AppChannel {
  const normalized = version.trim().toLowerCase();
  if (/(^|[.-])dev([.-]|$)/.test(normalized)) {
    return 'desarrollo';
  }
  if (/(^|[.-])(rc|beta|alpha|preview)([.-]|$)/.test(normalized)) {
    return 'preview';
  }
  return 'estable';
}

export function getChannelLabel(channel: AppChannel): string {
  switch (channel) {
    case 'desarrollo':
      return 'Desarrollo';
    case 'preview':
      return 'Preview';
    case 'estable':
      return 'Estable';
  }
}

export function getChannelShortTag(channel: AppChannel): string {
  switch (channel) {
    case 'desarrollo':
      return 'DEV';
    case 'preview':
      return 'RC';
    case 'estable':
      return 'OK';
  }
}

export function formatVersionBadge(version: string, channel: AppChannel): string {
  const suffix =
    channel === 'desarrollo' ? 'Dev' : channel === 'preview' ? 'Preview' : 'Estable';
  return `v${version} · ${suffix}`;
}

/**
 * Compares the running build against /version.json using exact inequality.
 * Intentionally avoids semver.gt so 0.0.1-dev can coexist with historical 1.x notes
 * without generating false-positive "update available" alerts.
 */
export function comparePublishedVersion(
  local: Pick<AppVersionInfo, 'version' | 'buildId'>,
  remote: Pick<AppVersionInfo, 'version' | 'buildId'>
): VersionComparisonResult {
  if (remote.version !== local.version) {
    return {
      hasUpdate: true,
      reason: 'version_changed',
      localVersion: local.version,
      localBuildId: local.buildId,
      remoteVersion: remote.version,
      remoteBuildId: remote.buildId,
    };
  }
  if (remote.buildId !== local.buildId) {
    return {
      hasUpdate: true,
      reason: 'build_changed',
      localVersion: local.version,
      localBuildId: local.buildId,
      remoteVersion: remote.version,
      remoteBuildId: remote.buildId,
    };
  }
  return {
    hasUpdate: false,
    reason: 'up_to_date',
    localVersion: local.version,
    localBuildId: local.buildId,
    remoteVersion: remote.version,
    remoteBuildId: remote.buildId,
  };
}

export function makeReleaseId(version: string): string {
  const safe = version.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  return `rel-${safe || '0-0-0'}`.slice(0, 64);
}

export const HISTORICAL_SEED_RELEASES: ReleaseEntry[] = [
  {
    id: makeReleaseId('1.2.0'),
    version: '1.2.0',
    channel: 'preview',
    date: '2026-12-28',
    notes: 'Arquitectura multisite admin + panel Q-Commerce, Shell dual-theme y RBAC 5 roles.',
    tenantId: DEFAULT_TENANT_ID,
    createdBy: 'historico',
  },
  {
    id: makeReleaseId('1.1.0'),
    version: '1.1.0',
    channel: 'estable',
    date: '2026-12-27',
    notes: 'Integración Firestore, corrección de carreras en carrito y logo centrado en header.',
    tenantId: DEFAULT_TENANT_ID,
    createdBy: 'historico',
  },
  {
    id: makeReleaseId('1.0.0'),
    version: '1.0.0',
    channel: 'estable',
    date: '2026-12-20',
    notes: 'Lanzamiento storefront PWA FrioYa para Barranquilla Norte y Riomar.',
    tenantId: DEFAULT_TENANT_ID,
    createdBy: 'historico',
  },
];

/**
 * Idempotently merges remote Firestore entries, local cache entries, and historical
 * seeds while always pinning the active build version (e.g. 0.0.1-dev) at index 0.
 */
export function mergeReleaseHistory(options: {
  currentInfo: AppVersionInfo;
  remoteEntries?: ReleaseEntry[];
  localEntries?: ReleaseEntry[];
  historicalSeeds?: ReleaseEntry[];
}): ReleaseEntry[] {
  const {
    currentInfo,
    remoteEntries = [],
    localEntries = [],
    historicalSeeds = HISTORICAL_SEED_RELEASES,
  } = options;

  const currentEntry: ReleaseEntry = {
    id: makeReleaseId(currentInfo.version),
    version: currentInfo.version,
    channel: currentInfo.channel,
    date: currentInfo.releaseDate.slice(0, 10),
    notes:
      'Versión inicial de desarrollo con fuente única en build, buildId y auditoría Zero-Trust.',
    tenantId: currentInfo.tenantId,
    isCurrent: true,
    createdBy: 'build-pipeline',
  };

  const map = new Map<string, ReleaseEntry>();

  for (const seed of historicalSeeds) {
    map.set(seed.version, { ...seed, isCurrent: false });
  }
  for (const local of localEntries) {
    if (!local || typeof local.version !== 'string' || !local.version.trim()) continue;
    const key = local.version.trim();
    if (key === currentInfo.version) {
      if (local.notes?.trim()) {
        currentEntry.notes = local.notes.trim();
      }
      continue;
    }
    map.set(key, {
      ...local,
      id: local.id || makeReleaseId(key),
      version: key,
      channel: local.channel ?? deriveReleaseChannel(key),
      tenantId: local.tenantId || DEFAULT_TENANT_ID,
      isCurrent: false,
    });
  }
  for (const remote of remoteEntries) {
    if (!remote || typeof remote.version !== 'string' || !remote.version.trim()) continue;
    const key = remote.version.trim();
    if (key === currentInfo.version) {
      if (remote.notes?.trim()) {
        currentEntry.notes = remote.notes.trim();
      }
      continue;
    }
    map.set(key, {
      ...remote,
      id: remote.id || makeReleaseId(key),
      version: key,
      channel: remote.channel ?? deriveReleaseChannel(key),
      tenantId: remote.tenantId || DEFAULT_TENANT_ID,
      isCurrent: false,
    });
  }

  const others = Array.from(map.values()).sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    if (byDate !== 0) return byDate;
    return b.version.localeCompare(a.version);
  });

  return [currentEntry, ...others];
}
