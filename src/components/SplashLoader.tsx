import React, { useEffect, useState } from 'react';
import { Snowflake } from 'lucide-react';
import { STATIC_PREVIEW_MODE } from '../config/appMode';

interface SplashLoaderProps {
  onFinish: () => void;
}

interface ConfettiPiece {
  id: number;
  left: string;
  width: number;
  height: number;
  color: string;
  duration: string;
  delay: string;
  drift: string;
  rounded: boolean;
}

const CONFETTI_COLORS = [
  '#FACC15', // Amarillo Carnaval
  '#EC4899', // Fucsia Garabato
  '#06B6D4', // Turquesa Marimonda
  '#22C55E', // Verde Congo
  '#FF6B00', // Naranja FrioYa
  '#A855F7', // Morado Neón
];

const CONFETTI_PIECES: ConfettiPiece[] = Array.from({ length: 34 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 2.95 + (idx % 3) * 1.4) % 98}%`,
  width: 7 + (idx % 4) * 2,
  height: idx % 3 === 0 ? 7 + (idx % 3) * 2 : 13 + (idx % 3) * 3,
  color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
  duration: `${2.2 + (idx % 5) * 0.42}s`,
  delay: `${-(idx % 7) * 0.35}s`,
  drift: `${(idx % 2 === 0 ? 1 : -1) * (16 + (idx % 4) * 12)}px`,
  rounded: idx % 4 === 0,
}));

const LOADING_MESSAGES = [
  'Cargando cava a 2°C en Alto Prado…',
  'Amarrando la Águila gigante en la moto…',
  '¡Esquivando maicena rumbo a tu puerta!',
  '¡Tu fría va volando pa’l parche!',
];

export const SplashLoader: React.FC<SplashLoaderProps> = ({ onFinish }) => {
  const [progress, setProgress] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const totalMs = 2800;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / totalMs);
      // Smooth easeOutCubic acceleration so it feels brisk and alive
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setIsExiting(true);
        window.setTimeout(onFinish, 360);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [onFinish]);

  const handleSkip = () => {
    if (STATIC_PREVIEW_MODE || isExiting) return;
    setIsExiting(true);
    window.setTimeout(onFinish, 240);
  };

  const statusText =
    progress < 28
      ? LOADING_MESSAGES[0]
      : progress < 60
      ? LOADING_MESSAGES[1]
      : progress < 88
      ? LOADING_MESSAGES[2]
      : LOADING_MESSAGES[3];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Cargando FrioYa"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#0B0F19] px-5 text-white transition-opacity duration-350 ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top Carnaval Neon Accent Strip */}
      <div
        className="cta-carnaval-wrap absolute top-0 inset-x-0 h-1.5"
        aria-hidden="true"
      />

      {/* Ambient Neon Radial Halos */}
      <div
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#06B6D4]/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#EC4899]/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF6B00]/15 blur-3xl"
        aria-hidden="true"
      />

      {/* Falling Colorful Confetti ("Papelitos de colores") */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {CONFETTI_PIECES.map((piece) => (
          <span
            key={piece.id}
            className="animate-confetti-fall absolute -top-6 block shadow-[0_0_8px_rgba(255,255,255,0.22)]"
            style={
              {
                left: piece.left,
                width: `${piece.width}px`,
                height: `${piece.height}px`,
                backgroundColor: piece.color,
                borderRadius: piece.rounded ? '9999px' : '2px',
                '--confetti-duration': piece.duration,
                '--confetti-delay': piece.delay,
                '--confetti-drift': piece.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Skip Intro Escape Hatch */}
      <button
        type="button"
        onClick={handleSkip}
        aria-disabled={STATIC_PREVIEW_MODE || undefined}
        tabIndex={STATIC_PREVIEW_MODE ? -1 : undefined}
        className={`absolute top-5 right-5 z-20 min-h-[40px] rounded-full border border-white/15 bg-[#131A2A]/80 px-4 text-xs font-bold text-slate-300 backdrop-blur-md transition ${
          STATIC_PREVIEW_MODE
            ? 'cursor-default'
            : 'hover:border-[#06B6D4]/60 hover:text-white cursor-pointer'
        }`}
      >
        Entrar ya
      </button>

      {/* Main Center Stage */}
      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        {/* Highlighted Official FrioYa Logo with Neon Halo */}
        <div className="relative mb-5 flex flex-col items-center">
          <div
            className="pointer-events-none absolute inset-0 scale-110 rounded-full bg-gradient-to-tr from-[#06B6D4]/30 via-[#FF6B00]/25 to-[#EC4899]/30 blur-2xl"
            aria-hidden="true"
          />
          <img
            src="/assets/aistudio/frioya_logo_oficial_transparente_ead27db9.png"
            alt="FrioYa — Licorería y Punto Frío Exprés"
            className="relative h-28 sm:h-32 w-auto object-contain select-none drop-shadow-[0_0_24px_rgba(6,182,212,0.55)]"
          />
          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#06B6D4]">
            <Snowflake className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
            <span>MODO CARNAVAL · BARRANQUILLA</span>
          </div>
        </div>

        {/* Funny Exaggerated Delivery Rider with Giant Águila Beer on Motorcycle */}
        <div className="relative w-full pt-2 pb-1">
          {/* Speeding Moto Rider Track */}
          <div className="relative h-28 w-full overflow-visible">
            <div
              className="absolute bottom-0 transition-[left] duration-75 ease-linear will-change-[left]"
              style={{
                left: `clamp(0%, calc(${progress}% - 76px), calc(100% - 140px))`,
              }}
            >
              <div className="animate-moto-bounce relative flex items-end">
                {/* Speed Wind Lines Behind Moto */}
                <div className="mb-4 mr-1 flex flex-col gap-1.5" aria-hidden="true">
                  <span className="animate-moto-streak block h-0.5 w-6 rounded-full bg-[#06B6D4]" />
                  <span
                    className="animate-moto-streak block h-0.5 w-9 rounded-full bg-[#FACC15]"
                    style={{ animationDelay: '0.12s' }}
                  />
                  <span
                    className="animate-moto-streak block h-0.5 w-5 rounded-full bg-[#EC4899]"
                    style={{ animationDelay: '0.24s' }}
                  />
                </div>

                {/* Custom Comic SVG: Small Delivery Moto Carrying Absurdly Giant Águila Bottle */}
                <svg
                  width="124"
                  height="96"
                  viewBox="0 0 132 102"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                  className="drop-shadow-[0_8px_16px_rgba(0,0,0,0.65)]"
                >
                  {/* Exhaust puff */}
                  <circle cx="10" cy="79" r="3.5" fill="#94A3B8" opacity="0.55" />
                  <circle cx="4" cy="75" r="2.2" fill="#06B6D4" opacity="0.5" />

                  {/* GIANT OVERSIZED ÁGUILA BEER BOTTLE STRAPPED ON BACK! */}
                  <g transform="translate(8, 2) rotate(-14 34 40)">
                    {/* Cold icy aura around giant bottle */}
                    <ellipse cx="32" cy="40" rx="22" ry="30" fill="#06B6D4" opacity="0.16" />
                    {/* Bottle Body (Classic Amber Gold Glass) */}
                    <path
                      d="M17 26C17 21 23 17 25 11L26 3H38L39 11C41 17 47 21 47 26V65C47 70 43 73 38 73H26C21 73 17 70 17 65V26Z"
                      fill="url(#amberBottleGrad)"
                      stroke="#FDE047"
                      strokeWidth="1.6"
                    />
                    {/* Gold Crown Cap */}
                    <rect x="25" y="1" width="14" height="4.5" rx="1.5" fill="#FACC15" />
                    {/* Classic Águila-inspired Yellow/Blue/Red Label */}
                    <rect x="18.5" y="34" width="27" height="22" rx="3.5" fill="#FACC15" />
                    <rect x="18.5" y="34" width="27" height="5" rx="2" fill="#1D4ED8" />
                    <path d="M23 44L32 40L41 44L32 48L23 44Z" fill="#DC2626" />
                    <text
                      x="32"
                      y="53"
                      textAnchor="middle"
                      fill="#0B0F19"
                      fontSize="5.4"
                      fontWeight="900"
                      fontFamily="sans-serif"
                    >
                      ÁGUILA
                    </text>
                    {/* Frosty condensation & ice droplets */}
                    <circle cx="24" cy="26" r="1.4" fill="#E0F2FE" />
                    <circle cx="41" cy="29" r="1.7" fill="#E0F2FE" />
                    <circle cx="23" cy="61" r="1.5" fill="#BAE6FD" />
                    <circle cx="42" cy="63" r="1.3" fill="#BAE6FD" />
                    {/* Shine highlight */}
                    <rect x="21" y="21" width="2.5" height="44" rx="1.2" fill="#FFFFFF" opacity="0.32" />
                  </g>

                  {/* Bungee cords tying the giant bottle to the tiny moto rack */}
                  <path
                    d="M25 56L54 68M22 44L52 63"
                    stroke="#EC4899"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />

                  {/* Delivery Rider (leaning forward humorously because of giant beer weight!) */}
                  {/* Rider Leg & Shoe */}
                  <path
                    d="M67 57L74 71L82 72"
                    stroke="#0F172A"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Rider Torso (FrioYa Neon Orange Jacket) */}
                  <path
                    d="M58 55C62 43 74 42 82 50L75 61L58 55Z"
                    fill="#FF6B00"
                  />
                  {/* Rider Arm reaching handlebars */}
                  <path
                    d="M72 47L89 53"
                    stroke="#FB923C"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  {/* Rider Helmet (Turquoise Carnaval Helmet + Neon Visor) */}
                  <circle cx="77" cy="36" r="9.5" fill="#06B6D4" stroke="#FFFFFF" strokeWidth="1.5" />
                  <path
                    d="M80 32C84 32 86.5 34.5 86.5 37.5H78V32H80Z"
                    fill="#0B0F19"
                  />
                  {/* Smile/Focus highlight on visor */}
                  <path d="M81 34L84.5 34.5" stroke="#22C55E" strokeWidth="1.3" strokeLinecap="round" />

                  {/* Tiny Delivery Motorcycle */}
                  {/* Rear Rack */}
                  <path d="M24 67H56" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
                  {/* Moto Chassis / Scooter Body */}
                  <path
                    d="M36 74C38 64 49 60 60 62L70 67H85L95 52H101L92 75H36Z"
                    fill="#1E293B"
                    stroke="#38BDF8"
                    strokeWidth="1.5"
                  />
                  {/* Moto Seat */}
                  <path d="M49 60H70C72 60 72 63 69 63H48L49 60Z" fill="#0F172A" />
                  {/* Handlebars & Neon Headlight Beam */}
                  <path d="M87 52H97" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
                  <polygon points="101,55 128,47 128,67" fill="url(#headlightBeam)" />
                  <circle cx="100" cy="56" r="3" fill="#FEF08A" />

                  {/* Spinning Rear Wheel */}
                  <g className="animate-wheel-spin">
                    <circle cx="42" cy="80" r="11" fill="#0F172A" stroke="#06B6D4" strokeWidth="3" />
                    <circle cx="42" cy="80" r="4" fill="#FACC15" />
                    <line x1="42" y1="71" x2="42" y2="89" stroke="#64748B" strokeWidth="1.6" />
                    <line x1="33" y1="80" x2="51" y2="80" stroke="#64748B" strokeWidth="1.6" />
                  </g>

                  {/* Spinning Front Wheel */}
                  <g className="animate-wheel-spin">
                    <circle cx="98" cy="80" r="11" fill="#0F172A" stroke="#EC4899" strokeWidth="3" />
                    <circle cx="98" cy="80" r="4" fill="#22C55E" />
                    <line x1="98" y1="71" x2="98" y2="89" stroke="#64748B" strokeWidth="1.6" />
                    <line x1="89" y1="80" x2="107" y2="80" stroke="#64748B" strokeWidth="1.6" />
                  </g>

                  <defs>
                    <linearGradient id="amberBottleGrad" x1="17" y1="3" x2="47" y2="73" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#F59E0B" />
                      <stop offset="0.55" stopColor="#B45309" />
                      <stop offset="1" stopColor="#78350F" />
                    </linearGradient>
                    <linearGradient id="headlightBeam" x1="101" y1="56" x2="128" y2="56" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#FACC15" stopOpacity="0.65" />
                      <stop offset="1" stopColor="#FACC15" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
          </div>

          {/* Carnaval Neon Loading Progress Bar */}
          <div className="relative h-4 w-full overflow-hidden rounded-full border border-white/15 bg-[#131A2A]/90 p-0.5 shadow-[0_0_24px_rgba(6,182,212,0.28)]">
            <div
              className="cta-carnaval-wrap relative h-full overflow-hidden rounded-full transition-[width] duration-75 ease-linear"
              style={{ width: `${Math.max(progress, 6)}%` }}
            >
              <span
                className="cta-carnaval-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Status Copy & Tabular Percentage */}
          <div className="mt-3 flex items-center justify-between gap-3 text-xs sm:text-sm">
            <span className="font-semibold text-slate-200 truncate">{statusText}</span>
            <span className="font-mono font-extrabold text-[#FACC15] tabular-nums shrink-0">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
