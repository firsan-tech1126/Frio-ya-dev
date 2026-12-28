import React, { useMemo, useState } from 'react';
import { Kanban, LayoutGrid, Plus, Table2, Trash2, X } from 'lucide-react';
import { DEFAULT_TENANT_ID } from '../../config/tenant';
import {
  PANEL_TRACKS,
  localPanelStore,
  type BoardTaskStatus,
  type EisenhowerQuadrant,
  type PanelTask,
  type PanelTrack,
} from './panelStore';

type BoardView = 'matrix' | 'table' | 'kanban' | 'review';

const QUADRANT_META: Record<
  EisenhowerQuadrant,
  { title: string; subtitle: string; className: string }
> = {
  Q1: {
    title: 'Q1 · Hacer Ya',
    subtitle: 'Urgente + Importante',
    className: 'border-rose-500/35 bg-rose-500/5',
  },
  Q2: {
    title: 'Q2 · Planificar',
    subtitle: 'No urgente + Importante',
    className: 'border-teal-500/35 bg-teal-500/5',
  },
  Q3: {
    title: 'Q3 · Delegar',
    subtitle: 'Urgente + Menor impacto',
    className: 'border-amber-500/35 bg-amber-500/5',
  },
  Q4: {
    title: 'Q4 · Eliminar / Backlog',
    subtitle: 'Baja urgencia e impacto',
    className: 'border-zinc-300 dark:border-white/15 bg-zinc-500/5',
  },
};

const STATUS_LABEL: Record<BoardTaskStatus, string> = {
  pendiente: 'Pendiente',
  en_progreso: 'En progreso',
  bloqueado: 'Bloqueado',
  hecho: 'Hecho',
};

export const PanelPriorityBoard: React.FC = () => {
  const [tasks, setTasks] = useState<PanelTask[]>(() => localPanelStore.loadTasks());
  const [view, setView] = useState<BoardView>('matrix');
  const [trackFilter, setTrackFilter] = useState<PanelTrack | 'todos'>('todos');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [track, setTrack] = useState<PanelTrack>('Dark Stores & SLA');
  const [quadrant, setQuadrant] = useState<EisenhowerQuadrant>('Q1');
  const [owner, setOwner] = useState('Ops Hub');

  const persist = (next: PanelTask[]) => {
    setTasks(next);
    localPanelStore.saveTasks(next);
  };

  const filtered = useMemo(
    () =>
      trackFilter === 'todos' ? tasks : tasks.filter((t) => t.track === trackFilter),
    [tasks, trackFilter]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const next: PanelTask = {
      id: `FY-${Math.floor(200 + Math.random() * 799)}`,
      title: title.trim(),
      track,
      quadrant,
      status: 'pendiente',
      owner: owner.trim() || 'Admin',
      dueLabel: 'Esta semana',
      tenantId: DEFAULT_TENANT_ID,
    };
    persist([next, ...tasks]);
    setTitle('');
    setModalOpen(false);
  };

  const updateStatus = (id: string, status: BoardTaskStatus) => {
    persist(tasks.map((t) => (t.id === id ? { ...t, status } : t)));
  };

  const removeTask = (id: string) => {
    persist(tasks.filter((t) => t.id !== id));
  };

  const doneCount = tasks.filter((t) => t.status === 'hecho').length;
  const blockedCount = tasks.filter((t) => t.status === 'bloqueado').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">Proyectos & Matriz Eisenhower</h1>
          <p className="text-xs text-zinc-500 dark:text-[#a0a0a7] mt-0.5">
            Priorización operativa Q-Commerce · {tasks.length} iniciativas ({doneCount} hechas, {blockedCount} bloqueadas).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-400 px-3.5 text-xs font-bold text-white cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Nueva iniciativa</span>
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'matrix' as const, label: 'Matriz 2×2', icon: LayoutGrid },
            { id: 'kanban' as const, label: 'Kanban', icon: Kanban },
            { id: 'table' as const, label: 'Tabla', icon: Table2 },
            { id: 'review' as const, label: 'Revisión semanal', icon: LayoutGrid },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setView(btn.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold cursor-pointer ${
                  view === btn.id
                    ? 'border-teal-500 bg-teal-500/15 text-teal-700 dark:text-[#30e9d4]'
                    : 'border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        <select
          aria-label="Filtrar por track"
          value={trackFilter}
          onChange={(e) => setTrackFilter(e.target.value as PanelTrack | 'todos')}
          className="min-h-[38px] rounded-xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] px-3 text-xs font-semibold"
        >
          <option value="todos">Todos los tracks</option>
          {PANEL_TRACKS.map((tr) => (
            <option key={tr} value={tr}>
              {tr}
            </option>
          ))}
        </select>
      </div>

      {/* Views */}
      {view === 'matrix' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['Q1', 'Q2', 'Q3', 'Q4'] as EisenhowerQuadrant[]).map((q) => {
            const items = filtered.filter((t) => t.quadrant === q);
            return (
              <section
                key={q}
                className={`rounded-2xl border p-4 space-y-3 ${QUADRANT_META[q].className}`}
              >
                <div>
                  <h2 className="text-sm font-extrabold">{QUADRANT_META[q].title}</h2>
                  <p className="text-[11px] text-zinc-500">{QUADRANT_META[q].subtitle}</p>
                </div>
                <div className="space-y-2">
                  {items.length === 0 ? (
                    <p className="text-xs text-zinc-500 py-2">Sin tareas en {q}.</p>
                  ) : (
                    items.map((task) => (
                      <div
                        key={task.id}
                        className="rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-3 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-bold leading-snug">{task.title}</div>
                          <button
                            type="button"
                            aria-label={`Eliminar ${task.id}`}
                            onClick={() => removeTask(task.id)}
                            className="text-zinc-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                          <span className="text-zinc-500">
                            {task.id} · {task.track}
                          </span>
                          <select
                            aria-label={`Estado de ${task.id}`}
                            value={task.status}
                            onChange={(e) =>
                              updateStatus(task.id, e.target.value as BoardTaskStatus)
                            }
                            className="rounded-md border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-1.5 py-0.5 text-[10px] font-bold"
                          >
                            {(Object.keys(STATUS_LABEL) as BoardTaskStatus[]).map((s) => (
                              <option key={s} value={s}>
                                {STATUS_LABEL[s]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {view === 'kanban' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {(['pendiente', 'en_progreso', 'bloqueado', 'hecho'] as BoardTaskStatus[]).map((st) => {
            const items = filtered.filter((t) => t.status === st);
            return (
              <section
                key={st}
                className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
                    {STATUS_LABEL[st]}
                  </h2>
                  <span className="text-xs font-black tabular-nums">{items.length}</span>
                </div>
                {items.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] p-3 space-y-2 text-xs"
                  >
                    <div className="font-bold">{task.title}</div>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500">
                      <span>{task.quadrant} · {task.owner}</span>
                      <select
                        value={task.status}
                        onChange={(e) =>
                          updateStatus(task.id, e.target.value as BoardTaskStatus)
                        }
                        className="rounded border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#0f0f10] px-1 py-0.5 text-[10px]"
                      >
                        {(Object.keys(STATUS_LABEL) as BoardTaskStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      )}

      {view === 'table' && (
        <div className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] text-[10px] font-bold uppercase text-zinc-500">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Iniciativa</th>
                <th className="px-4 py-3">Track</th>
                <th className="px-4 py-3">Cuadrante</th>
                <th className="px-4 py-3">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-white/5">
              {filtered.map((task) => (
                <tr key={task.id}>
                  <td className="px-4 py-3 font-mono font-bold">{task.id}</td>
                  <td className="px-4 py-3 font-semibold">{task.title}</td>
                  <td className="px-4 py-3 text-zinc-500">{task.track}</td>
                  <td className="px-4 py-3 font-bold">{task.quadrant}</td>
                  <td className="px-4 py-3">
                    <select
                      value={task.status}
                      onChange={(e) =>
                        updateStatus(task.id, e.target.value as BoardTaskStatus)
                      }
                      className="rounded-lg border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-2 py-1 text-[11px] font-semibold"
                    >
                      {(Object.keys(STATUS_LABEL) as BoardTaskStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {view === 'review' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PANEL_TRACKS.map((tr) => {
            const trackTasks = tasks.filter((t) => t.track === tr);
            const completed = trackTasks.filter((t) => t.status === 'hecho').length;
            const pct =
              trackTasks.length > 0 ? Math.round((completed / trackTasks.length) * 100) : 0;
            return (
              <div
                key={tr}
                className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#12151C] p-4 space-y-2"
              >
                <div className="text-xs font-extrabold">{tr}</div>
                <div className="text-2xl font-black tabular-nums">{pct}%</div>
                <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-white/10 overflow-hidden">
                  <div className="h-full bg-teal-500" style={{ width: `${pct}%` }} />
                </div>
                <div className="text-[11px] text-zinc-500">
                  {completed} de {trackTasks.length} iniciativas cerradas
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleAdd}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-white/15 bg-white dark:bg-[#12151C] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Nueva iniciativa</h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Título</span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold">Track Q-Commerce</span>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value as PanelTrack)}
                className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
              >
                {PANEL_TRACKS.map((tr) => (
                  <option key={tr} value={tr}>
                    {tr}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold">Cuadrante</span>
                <select
                  value={quadrant}
                  onChange={(e) => setQuadrant(e.target.value as EisenhowerQuadrant)}
                  className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
                >
                  <option value="Q1">Q1 · Hacer Ya</option>
                  <option value="Q2">Q2 · Planificar</option>
                  <option value="Q3">Q3 · Delegar</option>
                  <option value="Q4">Q4 · Backlog</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs">
                <span className="font-semibold">Responsable</span>
                <input
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl border border-zinc-200 dark:border-white/15 bg-zinc-50 dark:bg-[#0f0f10] px-3 text-xs"
                />
              </label>
            </div>
            <button
              type="submit"
              className="w-full min-h-[42px] rounded-xl bg-orange-500 hover:bg-orange-400 text-xs font-bold text-white cursor-pointer"
            >
              Crear en tablero
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
