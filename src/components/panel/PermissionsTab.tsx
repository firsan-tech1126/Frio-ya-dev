import React, { useState } from 'react';
import { Info, Shield, UserCheck, UserPlus } from 'lucide-react';
import { DEFAULT_TENANT_ID, STORAGE_KEYS } from '../../config/tenant';
import { useFirebase } from '../../contexts/FirebaseContext';
import { HUB_LIST, ROLE_META, type AdminRole, type ApprovalStatus } from '../../utils/rbac';

interface StaffRecord {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  hubs: string[];
  status: ApprovalStatus;
  tenantId: string;
}

const INITIAL_STAFF: StaffRecord[] = [
  {
    id: 'st-1',
    name: 'Dirección Operaciones',
    email: 'ops@frioya.ai.studio',
    role: 'admin_ops',
    hubs: HUB_LIST.map((h) => h.name),
    status: 'aprobado',
    tenantId: DEFAULT_TENANT_ID,
  },
  {
    id: 'st-2',
    name: 'Comercial Norte',
    email: 'comercial@frioya.ai.studio',
    role: 'gestor_comercial',
    hubs: ['Hub Alto Prado', 'Hub Buenavista'],
    status: 'aprobado',
    tenantId: DEFAULT_TENANT_ID,
  },
  {
    id: 'st-3',
    name: 'Coordinador Flota',
    email: 'flota@frioya.ai.studio',
    role: 'conductor_flota',
    hubs: ['Hub Riomar'],
    status: 'pendiente',
    tenantId: DEFAULT_TENANT_ID,
  },
];

function loadStaff(): StaffRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.staffDirectory);
    if (!raw) return INITIAL_STAFF;
    const parsed = JSON.parse(raw) as StaffRecord[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_STAFF;
  } catch {
    return INITIAL_STAFF;
  }
}

export const PermissionsTab: React.FC = () => {
  const { user } = useFirebase();
  const [staff] = useState<StaffRecord[]>(() => loadStaff());
  const [apiFeedback, setApiFeedback] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const probeServerStaffApi = async () => {
    setChecking(true);
    setApiFeedback(null);
    try {
      const token = user ? await user.getIdToken() : '';
      const res = await fetch('/api/admin/staff', {
        method: 'GET',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const body = (await res.json()) as { error?: string; message?: string };
        setApiFeedback(
          `HTTP ${res.status}: ${body.message ?? body.error ?? 'Respuesta del servidor recibida.'}`
        );
      } else {
        setApiFeedback(
          `HTTP ${res.status}: Respuesta no-JSON recibida (verificar rewrite /api/*).`
        );
      }
    } catch {
      setApiFeedback('No fue posible contactar /api/admin/staff.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">Permisos RBAC & Staff</h1>
          <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
            Roles aislados bajo tenant <code className="font-mono">{DEFAULT_TENANT_ID}</code>. Nunca se crean usuarios desde el navegador.
          </p>
        </div>
        <button
          type="button"
          disabled={checking}
          onClick={() => void probeServerStaffApi()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3 text-xs font-bold text-teal-700 dark:text-[#30e9d4] cursor-pointer disabled:opacity-60"
        >
          <UserPlus className="h-4 w-4" />
          <span>{checking ? 'Consultando...' : 'Probar API /api/admin/staff'}</span>
        </button>
      </div>

      {/* IAM Boundary Notice */}
      <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">
            Provisión real de usuarios y custom claims pendiente de confirmación IAM
          </p>
          <p className="text-[11px] leading-relaxed opacity-90">
            El endpoint <code>/api/admin/staff</code> responde en modo seguro (<code>HTTP 501</code>) hasta confirmar que eres propietario IAM del proyecto Firebase para habilitar <code>firebase-admin</code>.
          </p>
        </div>
      </div>

      {apiFeedback && (
        <div className="rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] px-4 py-3 text-xs font-mono">
          {apiFeedback}
        </div>
      )}

      {/* Role Catalog */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {(Object.keys(ROLE_META) as AdminRole[]).map((roleId) => {
          const meta = ROLE_META[roleId];
          return (
            <div
              key={roleId}
              className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                  <Shield className="h-3.5 w-3.5 text-teal-500" />
                  {meta.label}
                </span>
                <span className="font-mono text-[10px] text-zinc-500">{meta.id}</span>
              </div>
              <p className="text-[11px] text-zinc-500 dark:text-[#a0a0a7] leading-relaxed">
                {meta.description}
              </p>
              <div className="pt-1 text-[10px] font-bold text-zinc-600 dark:text-zinc-300">
                {meta.allowedTabs.length} módulos habilitados
                {meta.canAccessPanel ? ' · Acceso Panel' : ''}
              </div>
            </div>
          );
        })}
      </div>

      {/* Staff Table */}
      <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] overflow-x-auto">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-200 dark:border-white/10">
          <UserCheck className="h-4 w-4 text-emerald-500" />
          <h2 className="text-sm font-extrabold">Directorio local de referencia ({staff.length})</h2>
        </div>
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] text-[10px] font-bold uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2.5">Integrante</th>
              <th className="px-4 py-2.5">Rol</th>
              <th className="px-4 py-2.5">Dark Stores</th>
              <th className="px-4 py-2.5">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200/70 dark:divide-white/5">
            {staff.map((member) => (
              <tr key={member.id}>
                <td className="px-4 py-3">
                  <div className="font-bold">{member.name}</div>
                  <div className="text-[11px] text-zinc-500 font-mono">{member.email}</div>
                </td>
                <td className="px-4 py-3 font-semibold">{ROLE_META[member.role].label}</td>
                <td className="px-4 py-3 text-zinc-500">{member.hubs.join(', ')}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      member.status === 'aprobado'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {member.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
