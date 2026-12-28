import React, { useEffect, useState } from "react";
import slidesData from "./slides.json";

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

interface HeroCarnavalBannerProps {
  onOrderClick?: () => void;
  intervalMs?: number;
}

const SLIDES = slidesData as CarnavalSlide[];

export const HeroCarnavalBanner: React.FC<HeroCarnavalBannerProps> = ({
  onOrderClick,
  intervalMs = 4500,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPaused, intervalMs]);

  const currentSlide = SLIDES[activeIndex];

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const goNext = () =>
    setActiveIndex((prev) => (prev + 1) % SLIDES.length);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#12151C] text-white shadow-2xl">
      {/* Barra superior animada con colores del Carnaval */}
      <div
        className="h-1.5 w-full transition-all duration-700"
        style={{
          backgroundImage: `linear-gradient(90deg, ${currentSlide.accentFrom}, #FACC15, ${currentSlide.accentTo})`,
        }}
      />

      {/* Bloque superior de Copy + CTA + Micro-datos (estilo tarjeta FrioYa) */}
      <div className="px-5 pt-6 pb-5 sm:px-8 sm:pt-8">
        <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide">
          <span aria-hidden="true">🎉</span>
          <span className="text-[#06B6D4] uppercase">¡MODO CARNAVAL ACTIVADO!</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-300 font-medium">Barranquilla Norte y Riomar</span>
        </div>

        <h1 className="mt-3 text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
          ¡Que no se te acabe la fría en plena recocha!
        </h1>

        <p className="mt-2.5 text-base font-bold text-slate-100 sm:text-lg">
          Tus frías vestidas de novia a domicilio en 20–30 min
        </p>

        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Cervezas heladas, licores, combos carnavaleros y hielo cristal volando pa&apos; tu casa.{" "}
          ¡Entrega exprés en Barranquilla para que la rumba no se apague! Trae tus retornables y
          ahorra <strong className="text-white">$6.000</strong> al instante en tu puerta.
        </p>

        <div className="mt-5">
          <button
            type="button"
            onClick={onOrderClick}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#FF8A1F] px-7 py-3.5 text-base font-extrabold text-white shadow-lg shadow-[#FF6B00]/35 transition hover:brightness-110 active:scale-[0.98]"
          >
            <span>¡Pide tu fría ya!</span>
            <span aria-hidden="true">🍻</span>
          </button>
        </div>

        {/* 3 Micro-datos de confianza */}
        <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/10 pt-5">
          <div>
            <p className="text-xs text-slate-400">Domicilio</p>
            <p className="mt-0.5 text-lg font-extrabold text-white sm:text-xl">$4.500</p>
            <p className="text-xs text-slate-400">(Llega volando)</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Retornables</p>
            <p className="mt-0.5 text-lg font-extrabold text-[#22C55E] sm:text-xl">- $6.000</p>
            <p className="text-xs text-slate-400">(Ahorro bacano)</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Entrega</p>
            <p className="mt-0.5 text-lg font-extrabold text-[#06B6D4] sm:text-xl">20–30 min</p>
            <p className="text-xs text-slate-400">(Cero sed)</p>
          </div>
        </div>
      </div>

      {/* Carrusel animado del pack de 6 imágenes de Carnaval */}
      <div
        className="relative mx-3 mb-3 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0F19] aspect-[16/9] sm:mx-6 sm:mb-6"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-all duration-700 ease-out ${
                isActive
                  ? "opacity-100 scale-100 z-10"
                  : "opacity-0 scale-105 z-0 pointer-events-none"
              }`}
            >
              <img
                src={slide.image}
                alt={slide.alt}
                className={`h-full w-full object-cover transition-transform duration-[5000ms] ease-linear ${
                  isActive ? "scale-105" : "scale-100"
                }`}
              />
              {/* Gradiente oscuro inferior para 100% de legibilidad del subtítulo publicitario */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19]/95 via-[#0B0F19]/35 to-transparent" />

              {/* Subtítulo publicitario animado por escena */}
              <div
                className={`absolute inset-x-0 bottom-0 p-4 sm:p-6 transition-all duration-500 ${
                  isActive ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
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
                <p className="mt-2 text-lg font-extrabold leading-tight text-white drop-shadow sm:text-2xl">
                  {slide.headline}
                </p>
                <p className="mt-1 max-w-xl text-xs font-medium leading-snug text-slate-200 sm:text-sm">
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
          aria-label="Imagen anterior del Carnaval"
          className="absolute left-2.5 top-1/2 z-20 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition hover:bg-[#FF6B00]"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Siguiente imagen del Carnaval"
          className="absolute right-2.5 top-1/2 z-20 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition hover:bg-[#FF6B00]"
        >
          ›
        </button>

        {/* Indicadores de progreso estilo fiesta */}
        <div className="absolute top-3 left-3 right-3 z-20 flex gap-1.5">
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Ver escena ${slide.badge}`}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/25"
            >
              <span
                className={`block h-full rounded-full transition-all duration-500 ${
                  idx === activeIndex
                    ? "w-full bg-gradient-to-r from-[#FF6B00] via-[#FACC15] to-[#06B6D4]"
                    : idx < activeIndex
                    ? "w-full bg-white/70"
                    : "w-0"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
