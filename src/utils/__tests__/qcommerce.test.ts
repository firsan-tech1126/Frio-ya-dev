import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_TENANT_ID } from '../../config/tenant';
import {
  getAdminBaseUrl,
  getPanelBaseUrl,
  getPanelSectionFromHash,
  isAdminDomain,
  isPanelDomain,
  isPreviewHostname,
  isStoreDomain,
  redirectIfAppSubdomain,
  resolveAppViewFromHash,
} from '../domainRouting';
import { getAppCheckClientStatus } from '../firebaseAppCheckHelper';
import {
  calculateDynamicDeliveryFee,
  calculateQCommerceSla,
  calculateReturnableBalance,
} from '../qcommerceMath';
import {
  canAccessAdmin,
  canAccessPanel,
  canRoleAccessTab,
  hasTenantAccess,
} from '../rbac';
import { evaluateStrictAdminPolicy } from '../strictAuthPolicy';
import { computeAtomicOrderDeductions } from '../atomicInventory';
import {
  HISTORICAL_SEED_RELEASES,
  comparePublishedVersion,
  deriveReleaseChannel,
  formatVersionBadge,
  mergeReleaseHistory,
} from '../versioning';

test('domainRouting identifies production subdomains and AI Studio previews', () => {
  assert.equal(isStoreDomain('frioya.ai.studio'), true);
  assert.equal(isAdminDomain('admin.frioya.ai.studio'), true);
  assert.equal(isPanelDomain('panel.frioya.ai.studio'), true);
  assert.equal(isAdminDomain('evil-admin.frioya.ai.studio'), false);

  const previewHost = 'ais-pre-smutjxyeizvmgq6hsw7ghu-65680044120.us-east1.run.app';
  assert.equal(isPreviewHostname(previewHost), true);
  assert.equal(resolveAppViewFromHash('#admin', previewHost), 'admin');
  assert.equal(resolveAppViewFromHash('#panel/permisos', previewHost), 'panel');
  assert.equal(getPanelSectionFromHash('#panel/permisos'), 'permisos');
  assert.equal(redirectIfAppSubdomain(previewHost, '#admin'), null);

  // Public storefront strict mode (when dedicated subdomain SSL certs are active)
  assert.equal(resolveAppViewFromHash('#admin', 'frioya.ai.studio', false), 'storefront');
  assert.equal(resolveAppViewFromHash('#panel', 'frioya.ai.studio', false), 'storefront');
  assert.equal(
    redirectIfAppSubdomain('frioya.ai.studio', '#admin', false),
    'https://frioya.ai.studio/'
  );
  assert.equal(getAdminBaseUrl('frioya.ai.studio', false), 'https://admin.frioya.ai.studio');
  assert.equal(getPanelBaseUrl('frioya.ai.studio', false), 'https://panel.frioya.ai.studio');

  // Temporary hash mode on primary domain while subdomain SSL certs are provisioned
  assert.equal(resolveAppViewFromHash('#admin', 'frioya.ai.studio', true), 'admin');
  assert.equal(resolveAppViewFromHash('#panel/permisos', 'frioya.ai.studio', true), 'panel');
  assert.equal(redirectIfAppSubdomain('frioya.ai.studio', '#admin', true), null);
  assert.equal(getAdminBaseUrl('frioya.ai.studio', true), 'https://frioya.ai.studio/#admin');
  assert.equal(getPanelBaseUrl('frioya.ai.studio', true), 'https://frioya.ai.studio/#panel');

  // URL builders stay on preview origin
  assert.ok(getAdminBaseUrl(previewHost).endsWith('/#admin'));
  assert.ok(getPanelBaseUrl(previewHost).endsWith('/#panel'));
});

test('rbac enforces 5 roles and isolated tenantId frioya-baq', () => {
  assert.equal(hasTenantAccess({ tenantId: DEFAULT_TENANT_ID }), true);
  assert.equal(hasTenantAccess({ tenantId: 'otro-tenant' }), false);

  assert.equal(
    canAccessAdmin({
      role: 'admin_ops',
      tenantId: DEFAULT_TENANT_ID,
      emailVerified: true,
      approvalStatus: 'aprobado',
    }),
    true
  );
  assert.equal(
    canAccessAdmin({
      role: 'admin',
      tenantId: 'otro-tenant',
      emailVerified: true,
      approvalStatus: 'aprobado',
    }),
    false
  );
  assert.equal(
    canAccessPanel({
      role: 'admin_ops',
      tenantId: DEFAULT_TENANT_ID,
      emailVerified: true,
      approvalStatus: 'aprobado',
    }),
    false
  );
  assert.equal(
    canAccessPanel({
      role: 'admin',
      tenantId: DEFAULT_TENANT_ID,
      emailVerified: true,
      approvalStatus: 'aprobado',
    }),
    true
  );

  assert.equal(canRoleAccessTab('conductor_flota', 'dispatch'), true);
  assert.equal(canRoleAccessTab('conductor_flota', 'analytics'), false);
  assert.equal(canRoleAccessTab('soporte', 'support_microservice'), true);
  assert.equal(canRoleAccessTab('gestor_comercial', 'panel_priority'), true);
});

test('strictAuthPolicy returns exact failure codes for Zero-Trust governance', () => {
  assert.equal(
    evaluateStrictAdminPolicy({ authenticated: false, emailVerified: false }).code,
    'UNAUTHENTICATED'
  );
  assert.equal(
    evaluateStrictAdminPolicy({ authenticated: true, emailVerified: false }).code,
    'EMAIL_NOT_VERIFIED'
  );
  assert.equal(
    evaluateStrictAdminPolicy({
      authenticated: true,
      emailVerified: true,
      tenantId: 'wrong-tenant',
      role: 'admin',
    }).code,
    'TENANT_MISMATCH'
  );
  assert.equal(
    evaluateStrictAdminPolicy({
      authenticated: true,
      emailVerified: true,
      tenantId: DEFAULT_TENANT_ID,
      role: 'admin_ops',
    }).code,
    'FORBIDDEN_ROLE'
  );
  assert.equal(
    evaluateStrictAdminPolicy({
      authenticated: true,
      emailVerified: true,
      tenantId: DEFAULT_TENANT_ID,
      role: 'admin',
      authTimeEpochSec: 1000,
      nowEpochSec: 1000 + 20 * 3600,
    }).code,
    'REAUTH_REQUIRED'
  );
  assert.equal(
    evaluateStrictAdminPolicy({
      authenticated: true,
      emailVerified: true,
      tenantId: DEFAULT_TENANT_ID,
      role: 'admin',
      requireMfa: true,
      mfaEnrolled: false,
    }).code,
    'MFA_REQUIRED'
  );
  assert.equal(
    evaluateStrictAdminPolicy({
      authenticated: true,
      emailVerified: true,
      tenantId: DEFAULT_TENANT_ID,
      role: 'admin',
      authTimeEpochSec: 1000,
      nowEpochSec: 1500,
    }).allowed,
    true
  );
});

test('qcommerceMath computes SLA health, dynamic fee, and returnable balance', () => {
  const now = Date.parse('2026-12-28T20:30:00Z');
  assert.equal(calculateQCommerceSla('2026-12-28T20:20:00Z', 30, now).health, 'ok');
  assert.equal(calculateQCommerceSla('2026-12-28T20:08:00Z', 30, now).health, 'warning');
  assert.equal(calculateQCommerceSla('2026-12-28T20:01:00Z', 30, now).health, 'critical');

  assert.equal(
    calculateDynamicDeliveryFee({
      baseFee: 4500,
      distanceKm: 2.0,
      surgeMode: 'normal',
      subtotal: 40000,
    }),
    4500
  );
  assert.equal(
    calculateDynamicDeliveryFee({
      baseFee: 4500,
      distanceKm: 3.5,
      surgeMode: 'lluvia',
      subtotal: 40000,
    }),
    6500
  );
  assert.equal(
    calculateDynamicDeliveryFee({
      baseFee: 4500,
      distanceKm: 5.0,
      surgeMode: 'noche',
      subtotal: 85000,
    }),
    0
  );

  const ret = calculateReturnableBalance({
    deliveredEmpty: 20,
    recoveredEmpty: 15,
    depositPerBottleCOP: 1000,
  });
  assert.equal(ret.pendingEmpty, 5);
  assert.equal(ret.pendingDepositCOP, 5000);
  assert.equal(ret.recoveryRatePct, 75);
});

test('firebaseAppCheckHelper flags secret leaks on client VITE_ variables', () => {
  const clean = getAppCheckClientStatus({
    VITE_APP_CHECK_ENFORCEMENT: 'log',
    VITE_RECAPTCHA_SITE_KEY: 'public-site-key-12345',
  });
  assert.equal(clean.mode, 'log');
  assert.equal(clean.ready, true);
  assert.equal(clean.containsSecret, false);

  const leaky = getAppCheckClientStatus({
    VITE_RECAPTCHA_SECRET_KEY: 'should-never-exist',
  });
  assert.equal(leaky.containsSecret, true);
});

test('versioning derives channel, checks exact buildId, and merges history idempotently', () => {
  assert.equal(deriveReleaseChannel('0.0.1-dev'), 'desarrollo');
  assert.equal(deriveReleaseChannel('0.2.0-rc.1'), 'preview');
  assert.equal(deriveReleaseChannel('0.2.0-beta.2'), 'preview');
  assert.equal(deriveReleaseChannel('1.0.0'), 'estable');
  assert.equal(formatVersionBadge('0.0.1-dev', 'desarrollo'), 'v0.0.1-dev · Dev');

  // Exact inequality prevents false positives when 0.0.1-dev coexists with 1.2.0 history
  assert.equal(
    comparePublishedVersion(
      { version: '0.0.1-dev', buildId: 'dev-aaa' },
      { version: '0.0.1-dev', buildId: 'dev-aaa' }
    ).hasUpdate,
    false
  );
  assert.equal(
    comparePublishedVersion(
      { version: '0.0.1-dev', buildId: 'dev-aaa' },
      { version: '0.0.1-dev', buildId: 'dev-bbb' }
    ).reason,
    'build_changed'
  );
  assert.equal(
    comparePublishedVersion(
      { version: '0.0.1-dev', buildId: 'dev-aaa' },
      { version: '0.0.2-dev', buildId: 'dev-bbb' }
    ).reason,
    'version_changed'
  );

  const merged = mergeReleaseHistory({
    currentInfo: {
      version: '0.0.1-dev',
      channel: 'desarrollo',
      channelLabel: 'Desarrollo',
      releaseDate: '2026-12-28T12:00:00Z',
      buildId: 'dev-aaa',
      tenantId: DEFAULT_TENANT_ID,
    },
    localEntries: [
      {
        id: 'rel-1-2-0',
        version: '1.2.0',
        channel: 'preview',
        date: '2026-12-28',
        notes: 'Nota preservada',
        tenantId: DEFAULT_TENANT_ID,
      },
    ],
    historicalSeeds: HISTORICAL_SEED_RELEASES,
  });
  assert.equal(merged[0].version, '0.0.1-dev');
  assert.equal(merged[0].isCurrent, true);
  assert.equal(merged.filter((r) => r.version === '1.2.0').length, 1);
  assert.ok(merged.some((r) => r.version === '1.0.0'));
});

test('computeAtomicOrderDeductions expands combo recipes and blocks overselling', () => {
  const inventory = [
    { productId: 'aguila', inStock: true, availableUnits: 10, depositPerUnitCOP: 1000 },
    { productId: 'hielo', inStock: true, availableUnits: 3 },
    {
      productId: 'combo-parche',
      inStock: true,
      availableUnits: 5,
      comboComponents: [
        { productId: 'aguila', unitsPerCombo: 6 },
        { productId: 'hielo', unitsPerCombo: 1 },
      ],
    },
  ];

  const okRes = computeAtomicOrderDeductions(inventory, [
    { productId: 'combo-parche', quantity: 1, withReturnable: false },
    { productId: 'aguila', quantity: 2, withReturnable: true },
  ]);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.deductions.aguila, 8);
  assert.equal(okRes.updatedUnits.aguila, 2);
  assert.equal(okRes.updatedUnits.hielo, 2);
  assert.equal(okRes.returnableDepositTotalCOP, 2000);

  const oversell = computeAtomicOrderDeductions(inventory, [
    { productId: 'combo-parche', quantity: 2, withReturnable: false },
  ]);
  assert.equal(oversell.ok, false);
  assert.equal(oversell.errorCode, 'INSUFFICIENT_STOCK');
});
