import React, { useEffect, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Share2, Snowflake } from 'lucide-react';
import slidesData from '../data/slides.json';
import { PWAInstallButton } from './PWAInstallButton';
import { STATIC_PREVIEW_MODE } from '../config/appMode';

interface CarnavalSlide {
  id: string;
  image: string;
  alt: string;
  badge: string;
  headline: string;
  subtitle: string;
  accentFrom: string;
  accentTo: string;
}

interface HeroCarnavalCarouselProps {
  onOrderClick?: () => void;
  deliveryFeeLabel?: string;
  etaLabel?: string;
  intervalMs?: number;
}

const SLIDES = slidesData as CarnavalSlide[];

export const HeroCarnavalCarousel: React.FC<HeroCarnavalCarouselProps> = ({
  onOrderClick,
  deliveryFeeLabel = '$4.500',
  etaLabel = '20–30 min',
  intervalMs = 4500,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [shareState, setShareState] = useState<'idle' | 'shared' | 'copied'>('idle');

  useEffect(() => {
    if (isPaused && !STATIC_PREVIEW_MODE) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPaused, intervalMs]);

  const currentSlide = SLIDES[activeIndex];

  const goPrev = () => {
    if (STATIC_PREVIEW_MODE) return;
    setActiveIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  };
  const goNext = () => {
    if (STATIC_PREVIEW_MODE) return;
    setActiveIndex((prev) => (prev + 1) % SLIDES.length);
  };

  const handleShareApp = async () => {
    if (STATIC_PREVIEW_MODE) return;
    const shareUrl = 'https://frioya.ai.studio';
    const shareData = {
      title: 'FrioYa — Licorería y Punto Frío Exprés',
      text: '¡Que no se te acabe la fría en plena recocha! Cervezas vestidas de novia y combos en 20–30 min en Barranquilla Norte y Riomar.',
      url: shareUrl,
    };

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share(shareData);
        setShareState('shared');
        window.setTimeout(() => setShareState('idle'), 2400);
        return;
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setShareState('copied');
        window.setTimeout(() => setShareState('idle'), 2400);
        return;
      }
    } catch {
      // Fallback below
    }

    const input = document.createElement('input');
    input.value = shareUrl;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    setShareState('copied');
    window.setTimeout(() => setShareState('idle'), 2400);
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#12151C] text-white shadow-2xl">
      {/* Barra superior animada con colores del Carnaval */}
      <div
        className="h-1.5 w-full transition-all duration-700"
        style={{
          backgroundImage: `linear-gradient(90deg, ${currentSlide.accentFrom}, #FACC15, ${currentSlide.accentTo})`,
        }}
        aria-hidden="true"
      />

      {/* Bloque superior de Copy + CTA + Micro-datos (base oscura elegante FrioYa) */}
      <div className="px-5 pt-6 pb-5 sm:px-8 sm:pt-8">
        <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold tracking-wide">
          <span aria-hidden="true">🎉</span>
          <span className="text-[#06B6D4] uppercase">¡MODO CARNAVAL ACTIVADO!</span>
          <span className="text-slate-500" aria-hidden="true">
            •
          </span>
          <span className="text-slate-300 font-medium">Barranquilla Norte y Riomar</span>
        </div>

        <h1 className="mt-3 text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
          ¡Que no se te acabe la fría en plena recocha!
        </h1>

        <p className="mt-2.5 text-base font-bold text-slate-100 sm:text-lg">
          Tus frías vestidas de novia a domicilio en 20–30 min
        </p>

        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Cervezas heladas, licores, combos carnavaleros y hielo cristal volando pa&apos; tu casa.{' '}
          ¡Entrega exprés en Barranquilla para que la rumba no se apague! Trae tus retornables y
          ahorra <strong className="text-white">$6.000</strong> al instante en tu puerta.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {/* CTA principal con físicas elásticas y keyframes Neón Carnaval */}
          <button
            type="button"
            onClick={() => {
              if (STATIC_PREVIEW_MODE) return;
              onOrderClick?.();
            }}
            aria-disabled={STATIC_PREVIEW_MODE || undefined}
            tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
            className={`cta-carnaval-wrap group relative inline-flex rounded-2xl p-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] focus-visible:ring-offset-2 focus-visible:ring-offset-[#12151C] ${
              STATIC_PREVIEW_MODE ? 'cursor-default' : 'cursor-pointer'
            }`}
          >
            <span className="cta-carnaval-core relative inline-flex min-h-[48px] items-center justify-center gap-2 overflow-hidden rounded-[14px] px-7 py-3 text-base font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] whitespace-nowrap">
              <span
                className="cta-carnaval-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                aria-hidden="true"
              />
              <span className="relative drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                ¡Pide tu fría ya!
              </span>
              <span
                aria-hidden="true"
                className="relative inline-block transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-125 group-hover:-rotate-12"
              >
                🍻
              </span>
            </span>
          </button>

          {/* Botón para compartir la app con enlace directo / Web Share API */}
          <button
            type="button"
            onClick={() => {
              if (STATIC_PREVIEW_MODE) return;
              void handleShareApp();
            }}
            aria-disabled={STATIC_PREVIEW_MODE || undefined}
            tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
            aria-label="Compartir la app de FrioYa"
            className={`inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border px-5 text-sm font-bold backdrop-blur-md transition-all duration-200 whitespace-nowrap ${
              STATIC_PREVIEW_MODE ? 'cursor-default' : 'active:scale-[0.96] cursor-pointer'
            } ${
              shareState !== 'idle'
                ? 'border-[#22C55E]/70 bg-[#22C55E]/15 text-[#22C55E]'
                : STATIC_PREVIEW_MODE
                ? 'border-[#06B6D4]/45 bg-[#131A2A]/85 text-white'
                : 'border-[#06B6D4]/45 bg-[#131A2A]/85 text-white hover:border-[#06B6D4] hover:bg-[#06B6D4]/15'
            }`}
          >
            {shareState !== 'idle' ? (
              <>
                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{shareState === 'copied' ? '¡Enlace copiado!' : '¡Compartido!'}</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-[#06B6D4] shrink-0" aria-hidden="true" />
                <span>Compartir app</span>
              </>
            )}
          </button>

          <PWAInstallButton />
        </div>

        {/* 3 Micro-datos de confianza */}
        <dl className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-4 border-t border-white/10 pt-5">
          <div>
            <dt className="text-xs text-slate-400">Domicilio</dt>
            <dd className="mt-0.5 text-base sm:text-xl font-extrabold text-white tabular-nums">
              {deliveryFeeLabel}
            </dd>
            <p className="text-[11px] sm:text-xs text-slate-400">(Llega volando)</p>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Retornables</dt>
            <dd className="mt-0.5 text-base sm:text-xl font-extrabold text-[#22C55E] tabular-nums">
              - $6.000
            </dd>
            <p className="text-[11px] sm:text-xs text-slate-400">(Ahorro bacano)</p>
          </div>
          <div>
            <dt className="text-xs text-slate-400">Entrega</dt>
            <dd className="mt-0.5 text-base sm:text-xl font-extrabold text-[#06B6D4] tabular-nums">
              {etaLabel}
            </dd>
            <p className="text-[11px] sm:text-xs text-slate-400">(Cero sed)</p>
          </div>
        </dl>
      </div>

      {/* Carrusel animado del pack de 6 imágenes de Carnaval */}
      <div
        className="relative mx-3 mb-3 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0F19] min-h-[250px] sm:min-h-0 aspect-[16/9] sm:mx-6 sm:mb-6"
        onMouseEnter={() => {
          if (!STATIC_PREVIEW_MODE) setIsPaused(true);
        }}
        onMouseLeave={() => {
          if (!STATIC_PREVIEW_MODE) setIsPaused(false);
        }}
      >
        {SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          const isBroken = Boolean(failedImages[slide.id]);

          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                isActive
                  ? 'opacity-100 scale-100 z-10'
                  : 'opacity-0 scale-105 z-0 pointer-events-none'
              }`}
            >
              {isBroken ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B0F19] via-[#131A2A] to-[#020e0c] p-6 text-center">
                  <Snowflake className="h-8 w-8 text-[#06B6D4]/80 mb-2" aria-hidden="true" />
                  <span className="text-xs font-semibold text-slate-300">{slide.badge}</span>
                </div>
              ) : (
                <img
                  src={slide.image}
                  alt={slide.alt}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [slide.id]: true }))
                  }
                  className={`h-full w-full object-cover transition-transform duration-[5000ms] ease-linear ${
                    isActive ? 'scale-105' : 'scale-100'
                  }`}
                />
              )}

              {/* Gradiente oscuro inferior para 100% de legibilidad del subtítulo publicitario */}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0F19]/95 via-[#0B0F19]/35 to-transparent"
                aria-hidden="true"
              />

              {/* Subtítulo publicitario animado por escena */}
              <div
                className={`absolute inset-x-0 bottom-0 p-4 sm:p-6 transition-all duration-500 ${
                  isActive ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                }`}
              >
                <span
                  className="inline-block rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0B0F19] shadow-md"
                  style={{
                    backgroundImage: `linear-gradient(90deg, ${slide.accentFrom}, ${slide.accentTo})`,
                  }}
                >
                  {slide.badge}
                </span>
                <p className="mt-2 text-base sm:text-2xl font-extrabold leading-tight text-white drop-shadow">
                  {slide.headline}
                </p>
                <p className="mt-1 max-w-xl text-xs sm:text-sm font-medium leading-snug text-slate-200 line-clamp-2">
                  {slide.subtitle}
                </p>
              </div>
            </div>
          );
        })}

        {/* Controles discretos izquierda / derecha */}
        <button
          type="button"
          onClick={goPrev}
          aria-disabled={STATIC_PREVIEW_MODE || undefined}
          tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
          aria-label="Imagen anterior del Carnaval"
          className={`absolute left-2.5 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition ${
            STATIC_PREVIEW_MODE ? 'cursor-default' : 'hover:bg-[#FF6B00] active:scale-95 cursor-pointer'
          }`}
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-disabled={STATIC_PREVIEW_MODE || undefined}
          tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
          aria-label="Siguiente imagen del Carnaval"
          className={`absolute right-2.5 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition ${
            STATIC_PREVIEW_MODE ? 'cursor-default' : 'hover:bg-[#FF6B00] active:scale-95 cursor-pointer'
          }`}
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Sello oficial de FrioYa en esquina superior derecha del banner */}
        <div className="pointer-events-none absolute top-7 right-3 sm:top-8 sm:right-5 z-20 flex items-center gap-2 rounded-2xl border border-white/20 bg-[#0B0F19]/80 px-2.5 py-1.5 sm:px-3.5 sm:py-2 backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.65),0_0_24px_rgba(6,182,212,0.28)]">
          <img
            src="/assets/aistudio/frioya_logo_oficial_transparente_ead27db9.png"
            alt="FrioYa Oficial"
            className="h-10 sm:h-12 md:h-14 w-auto object-contain select-none drop-shadow-[0_0_12px_rgba(255,107,0,0.45)]"
          />
        </div>

        {/* Indicadores de progreso estilo stories */}
        <div className="absolute top-3 left-3 right-3 z-20 flex gap-1.5">
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => {
                if (STATIC_PREVIEW_MODE) return;
                setActiveIndex(idx);
              }}
              aria-disabled={STATIC_PREVIEW_MODE || undefined}
              tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
              aria-label={`Ver escena ${slide.badge}`}
              className={`h-1.5 flex-1 overflow-hidden rounded-full bg-white/25 ${
                STATIC_PREVIEW_MODE ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <span
                className={`block h-full rounded-full transition-all duration-500 ${
                  idx === activeIndex
                    ? 'w-full bg-gradient-to-r from-[#FF6B00] via-[#FACC15] to-[#06B6D4]'
                    : idx < activeIndex
                    ? 'w-full bg-white/70'
                    : 'w-0'
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
