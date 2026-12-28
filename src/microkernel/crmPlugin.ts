import { DEFAULT_TENANT_ID } from '../config/tenant';
import type { Order } from '../types/store';
import { microkernel, type MicrokernelPlugin } from './kernel';

export type CustomerSegment = 'VIP' | 'Frecuente' | 'Nuevo' | 'Riesgo Churn';

export interface CrmCustomerRecord {
  id: string;
  name: string;
  phone: string;
  zoneName: string;
  address: string;
  placeId: string;
  ordersCount: number;
  totalSpentCOP: number;
  avgTicketCOP: number;
  pendingReturnables: number;
  couponBalanceCOP: number;
  favoriteWindow: string;
  segment: CustomerSegment;
  lastOrderAt: string;
}

function deriveSegment(ordersCount: number, totalSpentCOP: number, lastOrderAt: string): CustomerSegment {
  const daysSince = Math.max(0, (Date.now() - Date.parse(lastOrderAt)) / (1000 * 60 * 60 * 24));
  if (ordersCount >= 3 && totalSpentCOP >= 250000) return 'VIP';
  if (daysSince > 14 && ordersCount >= 1) return 'Riesgo Churn';
  if (ordersCount >= 2) return 'Frecuente';
  return 'Nuevo';
}

export const crmPlugin: MicrokernelPlugin<Order[], CrmCustomerRecord[]> = {
  id: 'frioya-crm-plugin',
  name: 'CRM Clientes Q-Commerce',
  version: '1.0.0',
  tenantId: DEFAULT_TENANT_ID,
  execute(orders: Order[]): CrmCustomerRecord[] {
    const grouped = new Map<string, Order[]>();
    for (const order of orders) {
      const key = order.phone.trim() || order.customerName.trim().toLowerCase();
      const list = grouped.get(key) ?? [];
      list.push(order);
      grouped.set(key, list);
    }

    const customers: CrmCustomerRecord[] = [];
    grouped.forEach((customerOrders, key) => {
      const sorted = [...customerOrders].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      const latest = sorted[0];
      const totalSpentCOP = sorted.reduce((sum, o) => sum + o.total, 0);
      const ordersCount = sorted.length;
      const pendingReturnables = sorted
        .filter((o) => o.status !== 'entregado')
        .reduce((sum, o) => sum + o.emptyBottlesTotal, 0);
      const placeKey = latest.zoneId.replace(/[^a-z0-9]/gi, '').slice(0, 12);

      customers.push({
        id: `cli-${key.replace(/[^a-z0-9]/gi, '').slice(0, 16) || 'anon'}`,
        name: latest.customerName,
        phone: latest.phone,
        zoneName: latest.zoneName,
        address: latest.address,
        placeId: `ChIJ_frioya_${placeKey}`,
        ordersCount,
        totalSpentCOP,
        avgTicketCOP: Math.round(totalSpentCOP / Math.max(1, ordersCount)),
        pendingReturnables,
        couponBalanceCOP: ordersCount >= 2 ? 5000 : 0,
        favoriteWindow: 'Vie–Sáb 7:00–11:00 pm',
        segment: deriveSegment(ordersCount, totalSpentCOP, latest.createdAt),
        lastOrderAt: latest.createdAt,
      });
    });

    return customers.sort((a, b) => b.totalSpentCOP - a.totalSpentCOP);
  },
};

microkernel.register(crmPlugin);
