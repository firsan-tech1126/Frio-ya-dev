export interface ComboComponentSpec {
  productId: string;
  unitsPerCombo: number;
}

export interface InventorySkuState {
  productId: string;
  inStock: boolean;
  availableUnits: number;
  depositPerUnitCOP?: number;
  comboComponents?: ComboComponentSpec[];
}

export interface OrderReservationLine {
  productId: string;
  quantity: number;
  withReturnable: boolean;
}

export interface AtomicDeductionResult {
  ok: boolean;
  errorCode?: 'SKU_NOT_FOUND' | 'OUT_OF_STOCK' | 'INSUFFICIENT_STOCK' | 'INVALID_QTY';
  errorProductId?: string;
  deductions: Record<string, number>;
  updatedUnits: Record<string, number>;
  returnableDepositTotalCOP: number;
}

/**
 * Pure planner used inside atomic Firestore transactions (and unit tests) to validate
 * stock availability, expand combo/pack component recipes, and compute returnable deposits.
 */
export function computeAtomicOrderDeductions(
  inventory: InventorySkuState[],
  lines: OrderReservationLine[]
): AtomicDeductionResult {
  const catalog = new Map<string, InventorySkuState>();
  for (const sku of inventory) {
    catalog.set(sku.productId, sku);
  }

  const deductions: Record<string, number> = {};
  let returnableDepositTotalCOP = 0;

  for (const line of lines) {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      return {
        ok: false,
        errorCode: 'INVALID_QTY',
        errorProductId: line.productId,
        deductions: {},
        updatedUnits: {},
        returnableDepositTotalCOP: 0,
      };
    }

    const sku = catalog.get(line.productId);
    if (!sku) {
      return {
        ok: false,
        errorCode: 'SKU_NOT_FOUND',
        errorProductId: line.productId,
        deductions: {},
        updatedUnits: {},
        returnableDepositTotalCOP: 0,
      };
    }
    if (!sku.inStock) {
      return {
        ok: false,
        errorCode: 'OUT_OF_STOCK',
        errorProductId: line.productId,
        deductions: {},
        updatedUnits: {},
        returnableDepositTotalCOP: 0,
      };
    }

    if (line.withReturnable && sku.depositPerUnitCOP) {
      returnableDepositTotalCOP += Math.max(0, Math.round(sku.depositPerUnitCOP)) * line.quantity;
    }

    const components =
      sku.comboComponents && sku.comboComponents.length > 0
        ? sku.comboComponents
        : [{ productId: sku.productId, unitsPerCombo: 1 }];

    for (const comp of components) {
      const targetSku = catalog.get(comp.productId);
      if (!targetSku) {
        return {
          ok: false,
          errorCode: 'SKU_NOT_FOUND',
          errorProductId: comp.productId,
          deductions: {},
          updatedUnits: {},
          returnableDepositTotalCOP: 0,
        };
      }
      if (!targetSku.inStock) {
        return {
          ok: false,
          errorCode: 'OUT_OF_STOCK',
          errorProductId: comp.productId,
          deductions: {},
          updatedUnits: {},
          returnableDepositTotalCOP: 0,
        };
      }
      const need = line.quantity * Math.max(1, Math.floor(comp.unitsPerCombo));
      deductions[comp.productId] = (deductions[comp.productId] ?? 0) + need;
    }
  }

  const updatedUnits: Record<string, number> = {};
  for (const [productId, qty] of Object.entries(deductions)) {
    const sku = catalog.get(productId)!;
    if (sku.availableUnits < qty) {
      return {
        ok: false,
        errorCode: 'INSUFFICIENT_STOCK',
        errorProductId: productId,
        deductions: {},
        updatedUnits: {},
        returnableDepositTotalCOP: 0,
      };
    }
    updatedUnits[productId] = sku.availableUnits - qty;
  }

  return {
    ok: true,
    deductions,
    updatedUnits,
    returnableDepositTotalCOP,
  };
}
