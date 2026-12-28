import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Plus,
  RotateCcw,
  Send,
  Snowflake,
  Trash2,
  X,
} from 'lucide-react';
import {
  askFrioBot,
  type FrioBotContext,
  type FrioBotMessage,
} from '../services/geminiChat';
import type { CartItem, Product } from '../types/store';
import { formatCOP } from '../utils/format';
import { SafeImage } from './SafeImage';

interface FrioBotWidgetProps {
  context: FrioBotContext;
  cart: CartItem[];
  hasFloatingCart: boolean;
  onAddToCart: (productId: string, withReturnable: boolean) => void;
}

const QUICK_CHIPS = [
  'Armar combo para 4 personas 🍻',
  '¿Qué me falta para envío gratis?',
  'Cervezas más frías y rápidas ⚡',
];

const INITIAL_WELCOME: FrioBotMessage = {
  id: 'welcome',
  role: 'assistant',
  text: '¡Qué más! Soy FrioBot, tu sommelier exprés en Barranquilla. Dime cuántas personas son o tu presupuesto y te armo el parche bien frío.',
};

const WHATSAPP_SUPPORT_URL =
  'https://wa.me/573000000000?text=' +
  encodeURIComponent('Hola FrioYa, necesito ayuda para armar mi pedido frío.');

export const FrioBotWidget: React.FC<FrioBotWidgetProps> = ({
  context,
  cart,
  hasFloatingCart,
  onAddToCart,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<FrioBotMessage[]>([INITIAL_WELCOME]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [addedFeedbackId, setAddedFeedbackId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, isLoading]);

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 160);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: FrioBotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsLoading(true);

    try {
      const response = await askFrioBot(nextHistory, context);
      const botMsg: FrioBotMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: response.reply,
        recommendedProductIds: response.recommendedProductIds,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No pudimos conectar con FrioBot en este instante.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: message,
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleAddRecommended = (product: Product) => {
    onAddToCart(product.id, product.isReturnable);
    setAddedFeedbackId(product.id);
    window.setTimeout(() => {
      setAddedFeedbackId((prev) => (prev === product.id ? null : prev));
    }, 1500);
  };

  const handleReset = () => {
    setMessages([INITIAL_WELCOME]);
    setInput('');
  };

  // Position cleanly above the floating pill cart bar whenever items are in cart
  const triggerPositionClass = hasFloatingCart
    ? 'bottom-[90px] right-4 md:bottom-[94px] md:right-8'
    : 'bottom-4 right-4 md:bottom-6 md:right-8';

  const panelPositionClass = hasFloatingCart
    ? 'bottom-[90px] right-4 md:bottom-[94px] md:right-8'
    : 'bottom-4 right-4 md:bottom-6 md:right-8';

  const showQuickChips = messages.length <= 1 && !isLoading;

  return (
    <>
      {/* Discreet Floating Toggle Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Abrir chat con FrioBot"
          className={`fixed ${triggerPositionClass} z-40 group flex items-center gap-2.5 rounded-full border border-white/15 bg-[#131A2A]/95 py-1.5 pl-3.5 pr-1.5 text-left shadow-xl shadow-black/50 backdrop-blur-2xl hover:border-[#06B6D4]/65 transition-all duration-200 active:scale-[0.96] cursor-pointer`}
        >
          <span className="text-xs font-semibold leading-tight text-slate-100 whitespace-nowrap sm:hidden">
            ¿Sin combo? <span className="text-[#06B6D4] font-bold">FrioBot</span>
          </span>
          <span className="hidden sm:inline text-xs font-semibold leading-tight text-slate-100 whitespace-nowrap">
            ¿Sin combo? ¡Pregúntale a <span className="text-[#06B6D4] font-bold">FrioBot</span> y la armamos al toque!
          </span>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#06B6D4] to-[#22C55E] text-[#0B0F19]">
            <Snowflake className="h-4 w-4" aria-hidden="true" />
          </span>
        </button>
      )}

      {/* Liquid Glass Obsidian Chat Panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="FrioBot — Sommelier Exprés"
          className={`fixed ${panelPositionClass} z-40 flex w-[calc(100vw-2rem)] max-w-[390px] max-h-[min(74vh,560px)] flex-col overflow-hidden rounded-3xl glass-surface-strong animate-sheet-up`}
        >
          {/* Ambient radial glow inside panel */}
          <div
            className="pointer-events-none absolute -top-16 -left-16 h-40 w-40 rounded-full opacity-20 blur-3xl"
            style={{ background: 'radial-gradient(circle, #14b8a6 0%, transparent 70%)' }}
            aria-hidden="true"
          />

          {/* Panel Header */}
          <div className="relative flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#30e9d4]/35 bg-[#020e0c]/90 text-[#30e9d4]">
                <Snowflake className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[#f4f4f5] leading-tight truncate">
                  FrioBot <span className="text-[#30e9d4] font-semibold">· Sommelier</span>
                </h2>
                <p className="text-[11px] text-[#a0a0a7] truncate">
                  {context.selectedZone.name} · Entrega {context.selectedZone.etaMin}-{context.selectedZone.etaMax} min
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reiniciar conversación"
                  title="Nueva consulta"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#a0a0a7] hover:bg-white/10 hover:text-[#f4f4f5] transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Cerrar FrioBot"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#a0a0a7] hover:bg-white/10 hover:text-[#f4f4f5] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div
            ref={scrollRef}
            className="relative flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              const recommendedProducts = (msg.recommendedProductIds ?? [])
                .map((id) => context.products.find((p) => p.id === id && p.inStock))
                .filter((p): p is Product => Boolean(p));

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-2`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'rounded-br-md border border-[#30e9d4]/30 bg-[#14b8a6]/20 text-[#f4f4f5]'
                        : msg.isError
                        ? 'rounded-bl-md border border-[#ef1a1a]/35 bg-[#ef1a1a]/10 text-[#f4f4f5]'
                        : 'rounded-bl-md border border-white/10 bg-[#0f0f10]/80 text-[#f4f4f5]'
                    }`}
                  >
                    {msg.text}

                    {msg.isError && (
                      <a
                        href={WHATSAPP_SUPPORT_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#17b77a] px-3 text-xs font-bold text-[#0f0f10] hover:bg-[#23faa9] transition-colors"
                      >
                        <span>Pedir por WhatsApp</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {/* Interactive 1-Click Product Recommendation Cards */}
                  {recommendedProducts.length > 0 && (
                    <div className="w-full space-y-2 pt-0.5">
                      {recommendedProducts.map((product) => {
                        const displayPrice = product.isReturnable
                          ? Math.max(0, product.price - product.returnableDiscount)
                          : product.price;
                        const qtyInCart = cart
                          .filter((item) => item.productId === product.id)
                          .reduce((sum, item) => sum + item.quantity, 0);
                        const justAdded = addedFeedbackId === product.id;

                        return (
                          <div
                            key={`${msg.id}-${product.id}`}
                            className="flex items-center justify-between gap-2.5 rounded-2xl border border-white/10 bg-[#1d1d20]/75 p-2 backdrop-blur-md"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#0f0f10]">
                                <SafeImage
                                  src={product.image}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#f4f4f5] truncate">
                                  {product.name}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#a0a0a7]">
                                  <span className="font-bold text-[#f4f4f5] tabular-nums">
                                    {formatCOP(displayPrice)}
                                  </span>
                                  {product.isReturnable && (
                                    <span className="inline-flex items-center gap-0.5 text-[#23faa9] font-medium">
                                      <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                                      Ret.
                                    </span>
                                  )}
                                  {qtyInCart > 0 && (
                                    <span className="font-mono text-[10px] text-[#30e9d4]">
                                      ({qtyInCart} en carrito)
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleAddRecommended(product)}
                              className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl px-3 text-xs font-extrabold whitespace-nowrap shrink-0 transition-all active:scale-[0.95] cursor-pointer ${
                                justAdded
                                  ? 'bg-[#17b77a] text-[#0f0f10]'
                                  : 'bg-[#ff6800] text-[#0f0f10] hover:bg-[#ff8f42]'
                              }`}
                            >
                              {justAdded ? (
                                <>
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Listo</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Agregar</span>
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-white/10 bg-[#0f0f10]/80 px-3.5 py-3 text-xs text-[#a0a0a7]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#30e9d4] animate-pulse" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#30e9d4] animate-pulse [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[#30e9d4] animate-pulse [animation-delay:300ms]" />
                  <span className="ml-1">Buscando en cava fría…</span>
                </div>
              </div>
            )}
          </div>

          {/* 3 Quick-Action Chips on Opening */}
          {showQuickChips && (
            <div className="relative flex flex-wrap gap-1.5 border-t border-white/10 bg-[#0f0f10]/55 px-3.5 py-2.5">
              {QUICK_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => void sendMessage(chip)}
                  className="min-h-[34px] rounded-full border border-[#30e9d4]/30 bg-[#020e0c]/75 px-3 text-[11px] font-semibold text-[#30e9d4] hover:border-[#30e9d4]/65 hover:bg-[#14b8a6]/20 transition-all active:scale-[0.97] cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="relative flex items-center gap-2 border-t border-white/10 bg-[#0f0f10]/85 p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ej: 6 personas, presupuesto $120.000..."
              disabled={isLoading}
              aria-label="Escribe tu mensaje a FrioBot"
              className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-white/15 bg-[#1d1d20]/70 px-3.5 text-sm text-[#f4f4f5] placeholder:text-[#a0a0a7] focus:border-[#30e9d4] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              aria-label="Enviar mensaje"
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#ff6800] text-[#0f0f10] hover:bg-[#ff8f42] disabled:opacity-45 disabled:hover:bg-[#ff6800] transition-all active:scale-[0.95] cursor-pointer disabled:cursor-not-allowed"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}
    </>
  );
};
