# Prompt listo para Google AI Studio — Rediseño Hero Carnaval FrioYa / La Cava Fría

## Cómo usar este paquete en AI Studio
1. Descomprime `frioya_carnaval_aistudio_pack.zip`.
2. Copia la carpeta `images/` dentro de tu proyecto en `public/images/carnaval/` (para que las rutas `/images/carnaval/01-marimonda.jpg` ... `06-bazar-guaro.jpg` carguen directo).
3. Opcionalmente adjunta `HeroCarnavalCarousel.tsx` y `slides.json` como referencia directa, y pega el siguiente prompt en AI Studio:

---

### Prompt para copiar y pegar en AI Studio

> Rediseña el banner principal (Hero Section) de la app **FrioYa / La Cava Fría** (ubicada en Alto Prado, cobertura Barranquilla Norte y Riomar) manteniendo la base oscura elegante (`#12151C` / `#0B0F19`) y el botón naranja vibrante (`#FF6B00`), e integrando el pack de **6 imágenes estrafalarias del Carnaval de Barranquilla** en un **carrusel animado** con subtítulos publicitarios de conversión que roten con cada escena.
>
> **1. Copy fijo superior de la tarjeta Hero (mantener exacto):**
> - Etiqueta superior: `🎉 ¡MODO CARNAVAL ACTIVADO! • Barranquilla Norte y Riomar`
> - Titular principal (H1): `¡Que no se te acabe la fría en plena recocha!`
> - Bajada destacada: `Tus frías vestidas de novia a domicilio en 20–30 min`
> - Subtítulo: `Cervezas heladas, licores, combos carnavaleros y hielo cristal volando pa' tu casa. ¡Entrega exprés en Barranquilla para que la rumba no se apague! Trae tus retornables y ahorra $6.000 al instante en tu puerta.`
> - Botón CTA naranja: `¡Pide tu fría ya! 🍻`
> - 3 micro-datos de confianza:
>   - Domicilio: `$4.500` *(Llega volando)*
>   - Retornables: `- $6.000` *(Ahorro bacano)*
>   - Entrega: `20–30 min` *(Cero sed)*
>
> **2. Carrusel animado de Carnaval (6 imágenes + transición + subtítulos publicitarios):**
> Coloca las 6 imágenes de `public/images/carnaval/` en un carrusel responsivo `aspect-[16/9]` debajo de los micro-datos con:
> - **Transición animada carnavalera**: *crossfade* suave (`700ms`) + efecto *Ken Burns* (zoom lento `scale-100` a `scale-105`), barra superior de acento multicolor que cambia de gradiente según el disfraz activo, indicadores de progreso tipo *stories* en la parte superior, flechas discretas y pausa automática al pasar el cursor (`hover`).
> - **Overlay oscuro inferior** (`bg-gradient-to-t from-[#0B0F19]/95 via-[#0B0F19]/35 to-transparent`) para garantizar 100% de legibilidad en móvil.
> - **Subtítulos publicitarios con entrada animada (`translate-y` + `opacity`) para cada imagen:**
>   1. `01-marimonda.jpg` — Badge `Modo Marimonda` | **¡Saca tu lado bacano!** — *Combos de frías bien vestidas de novia volando pa' tu puerta en 20–30 min.*
>   2. `02-garabato.jpg` — Badge `Ritual del Garabato` | **¡Que la vida le gane a la sed!** — *Pide cervezas heladas, licores y hielo cristal antes de que se apague la rumba.*
>   3. `03-congo.jpg` — Badge `Pura Tradición Congo` | **¡Que suene el tambor y no falte la fría!** — *Entrega tus envases retornables en tu puerta y ahorra $6.000 al instante.*
>   4. `04-cumbia-puloy.jpg` — Badge `Noche de Cumbia` | **Prende la fiesta sin salir de casa** — *Cervezas heladas y combos carnavaleros desde Alto Prado con domicilio a $4.500.*
>   5. `05-verbena-maicena.jpg` — Badge `Verbena y Picó` | **¿Llenos de maicena y se acabó el guaro?** — *Te llevamos el aguardiente y las frías heladas antes de que se acabe la canción.*
>   6. `06-bazar-guaro.jpg` — Badge `Bazar y Recocha` | **¡Guaro helado, limón y balde de hielo!** — *Arma el combo pa' todo el parche y recibe volando en Barranquilla Norte y Riomar.*
>
> Usa el componente adjunto `HeroCarnavalCarousel.tsx` y `slides.json` como base directa para implementarlo en React + Tailwind CSS, conectando el botón `¡Pide tu fría ya! 🍻` al catálogo de bebidas.
