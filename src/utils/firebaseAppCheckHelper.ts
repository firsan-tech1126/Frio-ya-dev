export type AppCheckMode = 'off' | 'log' | 'enforce';

export interface AppCheckClientStatus {
  mode: AppCheckMode;
  siteKeyConfigured: boolean;
  ready: boolean;
  containsSecret: boolean;
}

/**
 * Inspects public-only App Check configuration.
 * Never reads or embeds secret keys on the client.
 */
export function getAppCheckClientStatus(env?: Record<string, string | undefined>): AppCheckClientStatus {
  const source = env ?? (typeof import.meta !== 'undefined' ? (import.meta.env as Record<string, string | undefined>) : {});
  const rawMode = (source.VITE_APP_CHECK_ENFORCEMENT ?? 'off').trim().toLowerCase();
  const mode: AppCheckMode =
    rawMode === 'enforce' || rawMode === 'log' ? rawMode : 'off';
  const siteKey = (source.VITE_RECAPTCHA_SITE_KEY ?? '').trim();
  const hasSecretLeak = Object.keys(source).some(
    (k) => k.startsWith('VITE_') && /SECRET|PRIVATE_KEY|SERVICE_ACCOUNT/i.test(k)
  );

  return {
    mode,
    siteKeyConfigured: siteKey.length > 10,
    ready: mode === 'off' || siteKey.length > 10,
    containsSecret: hasSecretLeak,
  };
}
