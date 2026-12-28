import { ORDER_STATUS_META } from '../data/catalog';
import type { Order, Product, Zone } from '../types/store';

export interface FrioBotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendedProductIds?: string[];
  isError?: boolean;
}

export interface FrioBotContext {
  products: Product[];
  selectedZone: Zone;
  cartItemCount: number;
  cartSubtotal: number;
  cartDeliveryFee: number;
  remainingForFreeDelivery: number;
  activeOrder: Order | null;
}

export interface FrioBotResponse {
  reply: string;
  recommendedProductIds: string[];
}

export async function askFrioBot(
  messages: FrioBotMessage[],
  context: FrioBotContext
): Promise<FrioBotResponse> {
  const cleanedMessages = messages
    .filter((m) => !m.isError && m.text.trim().length > 0)
    .slice(-10)
    .map((m) => ({
      role: m.role,
      text: m.text.trim(),
    }));

  if (
    cleanedMessages.length === 0 ||
    cleanedMessages[cleanedMessages.length - 1].role !== 'user'
  ) {
    throw new Error('Escribe una pregunta para FrioBot.');
  }

  const payload = {
    messages: cleanedMessages,
    catalog: context.products.map((p) => ({
      id: p.id,
      name: p.name,
      presentation: p.presentation,
      category: p.category,
      priceCOP: p.price,
      inStock: p.inStock,
      isReturnable: p.isReturnable,
      returnableDiscount: p.returnableDiscount,
      isCold: p.isCold,
      sku: p.sku,
    })),
    cart: {
      itemCount: context.cartItemCount,
      subtotal: context.cartSubtotal,
      deliveryFee: context.cartDeliveryFee,
      remainingForFreeDelivery: context.remainingForFreeDelivery,
      zoneName: context.selectedZone.name,
      etaLabel: `${context.selectedZone.etaMin}-${context.selectedZone.etaMax} min`,
      pointOfSale: context.selectedZone.pointOfSale,
    },
    activeOrder: context.activeOrder
      ? {
          id: context.activeOrder.id,
          statusLabel: ORDER_STATUS_META[context.activeOrder.status].label,
          etaLabel: context.activeOrder.etaLabel,
          zoneName: context.activeOrder.zoneName,
          emptyBottlesTotal: context.activeOrder.emptyBottlesTotal,
        }
      : null,
  };

  let response: Response;
  try {
    response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Sin conexión con FrioBot. Puedes pedir directo por WhatsApp.');
  }

  let data: { reply?: string; recommendedProductIds?: string[]; error?: string } = {};
  try {
    data = (await response.json()) as typeof data;
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok) {
    throw new Error(
      data.error || 'No pudimos responder en este momento. Intenta de nuevo o escríbenos por WhatsApp.'
    );
  }

  return {
    reply:
      typeof data.reply === 'string' && data.reply.trim()
        ? data.reply.trim()
        : 'Aquí tienes unas opciones bien frías para tu parche.',
    recommendedProductIds: Array.isArray(data.recommendedProductIds)
      ? data.recommendedProductIds
      : [],
  };
}
