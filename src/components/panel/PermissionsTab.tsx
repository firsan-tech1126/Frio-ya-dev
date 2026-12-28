import React, { useState } from 'react';
import { RefreshCw, Shield, UserCheck, UserPlus } from 'lucide-react';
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
  const [staff, setStaff] = useState<StaffRecord[]>(() => loadStaff());
  const [apiFeedback, setApiFeedback] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const [emailInput, setEmailInput] = useState('');
  const [roleInput, setRoleInput] = useState<AdminRole>('admin_ops');
  const [assigning, setAssigning] = useState(false);

  const syncStaffFromServer = async () => {
    setChecking(true);
    setApiFeedback(null);
    try {
      const token = user ? await user.getIdToken() : '';
      const res = await fetch('/api/admin/staff', {
        method: 'GET',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          'X-FrioYa-Tenant': DEFAULT_TENANT_ID,
        },
        cache: 'no-store',
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const body = (await res.json()) as {
          ok?: boolean;
          staff?: Array<{
            uid: string;
            email: string;
            displayName: string;
            role: AdminRole;
            hubIds: string[];
          }>;
          error?: string;
        };
        if (res.ok && Array.isArray(body.staff)) {
          const mapped: StaffRecord[] = body.staff.map((m) => ({
            id: m.uid,
            name: m.displayName || m.email,
            email: m.email,
            role: m.role,
            hubs: m.hubIds,
            status: 'aprobado',
            tenantId: DEFAULT_TENANT_ID,
          }));
          if (mapped.length > 0) setStaff(mapped);
          setApiFeedback(`HTTP 200: ${mapped.length} cuentas activas con tenantId=${DEFAULT_TENANT_ID}.`);
        } else {
          setApiFeedback(`HTTP ${res.status}: ${body.error ?? 'Error al consultar staff.'}`);
        }
      } else {
        setApiFeedback(`HTTP ${res.status}: Respuesta no-JSON recibida.`);
      }
    } catch {
      setApiFeedback('No fue posible contactar /api/admin/staff.');
    } finally {
      setChecking(false);
    }
  };

  const assignCustomClaims = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setAssigning(true);
    setApiFeedback(null);
    try {
      const token = user ? await user.getIdToken() : '';
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          'X-FrioYa-Tenant': DEFAULT_TENANT_ID,
        },
        body: JSON.stringify({
          email: emailInput.trim(),
          role: roleInput,
          hubIds: HUB_LIST.map((h) => h.id),
        }),
      });
      const body = (await res.json()) as { ok?: boolean; error?: string; code?: string };
      if (res.ok) {
        setApiFeedback(
          `Custom Claims asignados: ${emailInput.trim()} → ${roleInput} (${DEFAULT_TENANT_ID}).`
        );
        setEmailInput('');
        void syncStaffFromServer();
      } else {
        setApiFeedback(`HTTP ${res.status}: ${body.error ?? body.code ?? 'No se pudo asignar el rol.'}`);
      }
    } catch {
      setApiFeedback('Error de red asignando Custom Claims en /api/admin/staff.');
    } finally {
      setAssigning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">Permisos RBAC & Staff</h1>
          <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
            Gestionado vía <code>firebase-admin</code> (<code>verifyIdToken(token, true)</code>) bajo{' '}
            <code className="font-mono">{DEFAULT_TENANT_ID}</code>.
          </p>
        </div>
        <button
          type="button"
          disabled={checking}
          onClick={() => void syncStaffFromServer()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3 text-xs font-bold text-teal-700 dark:text-[#30e9d4] cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          <span>{checking ? 'Sincronizando...' : 'Sincronizar /api/admin/staff'}</span>
        </button>
      </div>

      {/* Assign Custom Claims Form */}
      <form
        onSubmit={(e) => void assignCustomClaims(e)}
        className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="email"
          required
          value={emailInput}
          onChange={(e) => setEmailInput(e.target.value)}
          placeholder="correo@frioya.ai.studio"
          className="flex-1 min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
        />
        <select
          aria-label="Rol RBAC"
          value={roleInput}
          onChange={(e) => setRoleInput(e.target.value as AdminRole)}
          className="min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs font-semibold"
        >
          {(Object.keys(ROLE_META) as AdminRole[]).map((roleId) => (
            <option key={roleId} value={roleId}>
              {ROLE_META[roleId].label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={assigning}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-4 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
        >
          <UserPlus className="h-4 w-4" />
          <span>{assigning ? 'Asignando...' : 'Asignar Claims'}</span>
        </button>
      </form>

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
          <h2 className="text-sm font-extrabold">Personal registrado ({staff.length})</h2>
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
