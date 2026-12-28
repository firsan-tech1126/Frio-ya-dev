import React, { useState } from 'react';
import { Activity, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { DEFAULT_TENANT_ID } from '../../config/tenant';
import { useFirebase } from '../../contexts/FirebaseContext';
import { getAppCheckClientStatus } from '../../utils/firebaseAppCheckHelper';

interface ProbeResult {
  endpoint: string;
  method: string;
  status: number | null;
  ok: boolean;
  htmlTrap: boolean;
  latencyMs: number;
  detail: string;
}

const PROBE_TARGETS: {
  endpoint: string;
  method: 'GET' | 'POST';
  authRequired?: boolean;
  body?: string;
}[] = [
  { endpoint: '/healthz', method: 'GET' },
  { endpoint: '/version.json', method: 'GET' },
  { endpoint: '/api/diagnostics', method: 'GET', authRequired: true },
  {
    endpoint: '/api/recaptcha/assessment',
    method: 'POST',
    body: JSON.stringify({ token: '', action: 'diagnostic_probe' }),
  },
];

export const ServerDiagnosticsTab: React.FC = () => {
  const { user } = useFirebase();
  const [results, setResults] = useState<ProbeResult[]>([]);
  const [running, setRunning] = useState(false);
  const appCheck = getAppCheckClientStatus();

  const runProbes = async () => {
    setRunning(true);
    const idToken = user ? await user.getIdToken().catch(() => '') : '';
    const next: ProbeResult[] = [];
    for (const target of PROBE_TARGETS) {
      const start = performance.now();
      const headers: Record<string, string> = {};
      if (target.body) headers['Content-Type'] = 'application/json';
      if (target.authRequired && idToken) {
        headers.Authorization = `Bearer ${idToken}`;
        headers['X-FrioYa-Tenant'] = DEFAULT_TENANT_ID;
      }

      try {
        const res = await fetch(target.endpoint, {
          method: target.method,
          headers,
          body: target.body,
          cache: 'no-store',
        });
        const latencyMs = Math.round(performance.now() - start);
        const contentType = res.headers.get('content-type') ?? '';
        const text = await res.text();
        const htmlTrap =
          contentType.includes('text/html') || text.trim().toLowerCase().startsWith('<!doctype');

        const isExpectedFailClosed =
          (target.endpoint.includes('recaptcha') && res.status === 503) ||
          (target.authRequired && (res.status === 401 || res.status === 503));

        next.push({
          endpoint: target.endpoint,
          method: target.method,
          status: res.status,
          ok: !htmlTrap && (res.status < 400 || Boolean(isExpectedFailClosed)),
          htmlTrap,
          latencyMs,
          detail: htmlTrap
            ? 'Alerta: rewrite SPA devolvió HTML en lugar de JSON.'
            : text.slice(0, 220),
        });
      } catch {
        next.push({
          endpoint: target.endpoint,
          method: target.method,
          status: null,
          ok: false,
          htmlTrap: false,
          latencyMs: Math.round(performance.now() - start),
          detail: 'Error de red contactando el backend Express.',
        });
      }
    }
    setResults(next);
    setRunning(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">Salud de Servidor & API</h1>
          <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
            /healthz público mínimo · /version.json sin caché · /api/diagnostics protegido con <code>requireStrictAdmin</code>.
          </p>
        </div>
        <button
          type="button"
          disabled={running}
          onClick={() => void runProbes()}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 px-4 text-xs font-bold text-zinc-950 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${running ? 'animate-spin' : ''}`} />
          <span>{running ? 'Ejecutando sondas...' : 'Ejecutar diagnóstico'}</span>
        </button>
      </div>

      {/* App Check Client Status */}
      <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-500" />
            <span>Modo App Check</span>
          </div>
          <div className="mt-1 text-lg font-black uppercase">{appCheck.mode}</div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase text-zinc-500">Clave pública sitio</div>
          <div className="mt-1 text-sm font-bold">
            {appCheck.siteKeyConfigured ? 'Configurada' : 'Pendiente (modo off)'}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase text-zinc-500">Exposición secretos VITE_</div>
          <div
            className={`mt-1 text-sm font-bold ${
              appCheck.containsSecret
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {appCheck.containsSecret ? 'Alerta detectada' : 'Limpio (0 secretos)'}
          </div>
        </div>
      </section>

      {/* Probe Results */}
      <div className="space-y-3">
        {results.length === 0 ? (
          <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-8 text-center text-xs text-zinc-500">
            <Activity className="h-6 w-6 mx-auto mb-2 text-zinc-400" />
            Pulsa «Ejecutar diagnóstico» para probar las rutas reales del servidor.
          </div>
        ) : (
          results.map((probe) => (
            <div
              key={probe.endpoint}
              className={`rounded-2xl border p-4 space-y-2 ${
                probe.ok
                  ? 'border-emerald-500/30 bg-emerald-500/5'
                  : 'border-rose-500/35 bg-rose-500/5'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-xs font-bold">
                  {probe.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500" />
                  )}
                  <span>{probe.method}</span>
                  <span>{probe.endpoint}</span>
                </div>
                <div className="text-xs font-mono tabular-nums">
                  HTTP {probe.status ?? 'ERR'} · {probe.latencyMs} ms
                </div>
              </div>
              <p className="text-[11px] font-mono text-zinc-600 dark:text-zinc-300 break-all">
                {probe.detail}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
