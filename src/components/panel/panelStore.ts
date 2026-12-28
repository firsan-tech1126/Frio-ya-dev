import { DEFAULT_TENANT_ID, STORAGE_KEYS } from '../../config/tenant';

export type EisenhowerQuadrant = 'Q1' | 'Q2' | 'Q3' | 'Q4';
export type BoardTaskStatus = 'pendiente' | 'en_progreso' | 'bloqueado' | 'hecho';

export type PanelTrack =
  | 'Dark Stores & SLA'
  | 'Flota & Riders'
  | 'Catálogo & Retornables'
  | 'App FrioYa & Promos'
  | 'Infraestructura & Seguridad';

export const PANEL_TRACKS: PanelTrack[] = [
  'Dark Stores & SLA',
  'Flota & Riders',
  'Catálogo & Retornables',
  'App FrioYa & Promos',
  'Infraestructura & Seguridad',
];

export interface PanelTask {
  id: string;
  title: string;
  track: PanelTrack;
  quadrant: EisenhowerQuadrant;
  status: BoardTaskStatus;
  owner: string;
  dueLabel: string;
  tenantId: string;
}

export interface PanelStoreAdapter {
  loadTasks(): PanelTask[];
  saveTasks(tasks: PanelTask[]): void;
}

const SEED_TASKS: PanelTask[] = [
  {
    id: 'FY-101',
    title: 'Reducir picking en Hub Alto Prado debajo de 4 min',
    track: 'Dark Stores & SLA',
    quadrant: 'Q1',
    status: 'en_progreso',
    owner: 'Ops Hub',
    dueLabel: 'Esta semana',
    tenantId: DEFAULT_TENANT_ID,
  },
  {
    id: 'FY-102',
    title: 'Activar batching corto de 2–3 pedidos en hora pico',
    track: 'Flota & Riders',
    quadrant: 'Q1',
    status: 'pendiente',
    owner: 'Flota BAQ',
    dueLabel: 'Viernes',
    tenantId: DEFAULT_TENANT_ID,
  },
  {
    id: 'FY-103',
    title: 'Estandarizar depósito de envases 330ml y canastas',
    track: 'Catálogo & Retornables',
    quadrant: 'Q2',
    status: 'en_progreso',
    owner: 'Comercial',
    dueLabel: 'Próxima semana',
    tenantId: DEFAULT_TENANT_ID,
  },
  {
    id: 'FY-104',
    title: 'Optimizar fotos WebP de combos de fin de semana',
    track: 'App FrioYa & Promos',
    quadrant: 'Q3',
    status: 'pendiente',
    owner: 'Contenido',
    dueLabel: 'Sprint actual',
    tenantId: DEFAULT_TENANT_ID,
  },
  {
    id: 'FY-105',
    title: 'Confirmar IAM de proyecto para provisión RBAC servidor',
    track: 'Infraestructura & Seguridad',
    quadrant: 'Q2',
    status: 'bloqueado',
    owner: 'Admin',
    dueLabel: 'Por definir',
    tenantId: DEFAULT_TENANT_ID,
  },
  {
    id: 'FY-106',
    title: 'Depurar registros antiguos del buffer GPS local',
    track: 'Infraestructura & Seguridad',
    quadrant: 'Q4',
    status: 'hecho',
    owner: 'Plataforma',
    dueLabel: 'Cerrado',
    tenantId: DEFAULT_TENANT_ID,
  },
];

export const localPanelStore: PanelStoreAdapter = {
  loadTasks(): PanelTask[] {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.panelBoard);
      if (!raw) return SEED_TASKS;
      const parsed = JSON.parse(raw) as PanelTask[];
      if (!Array.isArray(parsed) || parsed.length === 0) return SEED_TASKS;
      return parsed;
    } catch {
      return SEED_TASKS;
    }
  },
  saveTasks(tasks: PanelTask[]): void {
    try {
      window.localStorage.setItem(STORAGE_KEYS.panelBoard, JSON.stringify(tasks));
    } catch {
      // ignore storage quota errors
    }
  },
};
