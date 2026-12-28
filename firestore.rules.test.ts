/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification)
 * Run with @firebase/rules-unit-testing against the Firebase Local Emulator Suite
 * when testing rules changes locally.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity spoofing on order creation',
    operation: 'create',
    path: 'orders/FY-9001',
    auth: { uid: 'alice', email: 'alice@example.com', email_verified: true },
    payload: { ownerId: 'bob', status: 'recibido' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-admin privilege escalation',
    operation: 'create',
    path: 'admins/alice',
    auth: { uid: 'alice', email: 'alice@example.com', email_verified: true },
    payload: { uid: 'alice', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow field injection on user profile',
    operation: 'update',
    path: 'users/alice',
    auth: { uid: 'alice', email: 'alice@example.com', email_verified: true },
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified email spoofing admin account',
    operation: 'update',
    path: 'products/aguila-original-six',
    auth: { uid: 'spoof', email: 'ca.rosania.cto@firsan.co', email_verified: false },
    payload: { price: 1000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-user PII read on private/info',
    operation: 'get',
    path: 'users/alice/private/info',
    auth: { uid: 'bob', email: 'bob@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Blanket order list query without owner scope',
    operation: 'list',
    path: 'orders',
    auth: { uid: 'bob', email: 'bob@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Customer modifying order status directly',
    operation: 'update',
    path: 'orders/FY-9001',
    auth: { uid: 'alice', email: 'alice@example.com', email_verified: true },
    payload: { status: 'entregado' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Terminal state modification by non-admin',
    operation: 'update',
    path: 'orders/FY-DELIVERED',
    auth: { uid: 'alice', email: 'alice@example.com', email_verified: true },
    payload: { status: 'recibido' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client-forged timestamp on order creation',
    operation: 'create',
    path: 'orders/FY-9002',
    auth: { uid: 'alice', email: 'alice@example.com', email_verified: true },
    payload: { ownerId: 'alice', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'ID poisoning with invalid characters',
    operation: 'create',
    path: 'orders/bad$id;drop',
    auth: { uid: 'alice', email: 'alice@example.com', email_verified: true },
    payload: { ownerId: 'alice' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value poisoning on product price',
    operation: 'update',
    path: 'products/aguila-original-six',
    auth: { uid: 'admin', email: 'ca.rosania.cto@firsan.co', email_verified: true },
    payload: { price: -5000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned order line item without parent order',
    operation: 'create',
    path: 'orders/nonexistent/items/item-1',
    auth: { uid: 'alice', email: 'alice@example.com', email_verified: true },
    payload: { productId: 'aguila-original-six', quantity: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 13,
    name: 'Cross-tenant release write rejected',
    operation: 'create',
    path: 'releases/rel-0-0-2-dev',
    auth: { uid: 'admin', email: 'ca.rosania.cto@firsan.co', email_verified: true },
    payload: {
      id: 'rel-0-0-2-dev',
      version: '0.0.2-dev',
      channel: 'desarrollo',
      date: '2026-12-28',
      notes: 'Intento cross-tenant',
      tenantId: 'otro-tenant',
      createdBy: 'admin',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 14,
    name: 'Non-admin user writing release registry',
    operation: 'create',
    path: 'releases/rel-0-0-2-dev',
    auth: { uid: 'alice', email: 'alice@example.com', email_verified: true },
    payload: {
      id: 'rel-0-0-2-dev',
      version: '0.0.2-dev',
      channel: 'desarrollo',
      date: '2026-12-28',
      notes: 'Sin rol admin',
      tenantId: 'frioya-baq',
      createdBy: 'alice',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 15,
    name: 'Release delete forbidden to preserve audit trail',
    operation: 'delete',
    path: 'releases/rel-0-0-1-dev',
    auth: { uid: 'admin', email: 'ca.rosania.cto@firsan.co', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
