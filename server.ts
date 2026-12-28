import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  IDEMPOTENCY_KEY_TTL_MS,
  createRateLimiter,
  getAppCheckMode,
  isIamOrCredentialError,
  requireAppCheck,
  requireStrictAdmin,
} from './src/middleware/auth.ts';
import { getAdminAuth, getAdminProjectMetadata } from './src/server/firebaseAdmin.ts';
import { DEFAULT_TENANT_ID, PRIMARY_DOMAIN } from './src/config/tenant.ts';
import { BUILD_VERSION_INFO } from './src/generated/versionInfo.ts';

const ALLOWED_STAFF_ROLES = new Set([
  'admin',
  'admin_ops',
  'gestor_comercial',
  'conductor_flota',
  'soporte',
]);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';
const FREE_DELIVERY_THRESHOLD = 80000;

interface CompactProduct {
  id: string;
  name: string;
  presentation: string;
  category: string;
  priceCOP: number;
  inStock: boolean;
  isReturnable: boolean;
  returnableDiscount: number;
  isCold: boolean;
  sku: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

interface ChatRequestBody {
  messages: ChatMessage[];
  catalog: CompactProduct[];
  cart: {
    itemCount: number;
    subtotal: number;
    deliveryFee: number;
    remainingForFreeDelivery: number;
    zoneName: string;
    etaLabel: string;
    pointOfSale: string;
  };
  activeOrder?: {
    id: string;
    statusLabel: string;
    etaLabel: string;
    zoneName: string;
    emptyBottlesTotal: number;
  } | null;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function buildSystemInstruction(body: ChatRequestBody): string {
  const catalogRows = (Array.isArray(body.catalog) ? body.catalog : [])
    .slice(0, 30)
    .map((p) => ({
      id: String(p.id).slice(0, 60),
      nombre: String(p.name).slice(0, 80),
      presentacion: String(p.presentation ?? '').slice(0, 50),
      cat: String(p.category).slice(0, 30),
      precioCOP: Number(p.priceCOP) || 0,
      retornable: p.isReturnable ? `si (-$${Number(p.returnableDiscount) || 0})` : 'no',
      fria: Boolean(p.isCold),
      stock: Boolean(p.inStock),
      sku: String(p.sku ?? '').slice(0, 24),
    }));

  const cartInfo = body.cart ?? {
    itemCount: 0,
    subtotal: 0,
    deliveryFee: 4500,
    remainingForFreeDelivery: FREE_DELIVERY_THRESHOLD,
    zoneName: 'Alto Prado',
    etaLabel: '20-30 min',
    pointOfSale: 'Hub Cra. 51B · Norte',
  };

  const orderLine = body.activeOrder
    ? `Pedido activo del cliente: ${body.activeOrder.id} · Estado: ${body.activeOrder.statusLabel} · Barrio: ${body.activeOrder.zoneName} · ETA: ${body.activeOrder.etaLabel}${
        body.activeOrder.emptyBottlesTotal > 0
          ? ` · Recolección: ${body.activeOrder.emptyBottlesTotal} envases vacíos`
          : ''
      }.`
    : 'El cliente no tiene pedidos activos por ahora.';

  return [
    'Eres FrioBot, el Sommelier Exprés de FrioYa (licorería y punto frío Q-Commerce en Barranquilla — Norte y Riomar: Alto Prado, Riomar, Villa Country, Buenavista, El Prado, Villa Santos, Ciudad Jardín, Bellavista).',
    'Reglas del negocio:',
    '- Entrega ultrarrápida en 20–35 min desde hubs refrigerados a 2°C.',
    `- Envío gratis desde $${FREE_DELIVERY_THRESHOLD.toLocaleString('es-CO')} COP (tarifa base $4.000–$5.500 COP según barrio).`,
    '- Si al cliente le falta poco para envío gratis, sugiere hielo, vasos o pasabocas reales del catálogo.',
    '- Envases retornables: al activarlos el domiciliario recoge las botellas vacías en la puerta.',
    '- Solo mayores de +18 años. Promueve siempre el consumo responsable; nunca incentivar consumo excesivo.',
    'Estilo de respuesta:',
    '- Español colombiano natural, cercano, ágil y breve (máximo 3–4 líneas en "reply").',
    '- No uses Markdown pesado; texto limpio y fácil de leer en celular.',
    '- NUNCA inventes productos, SKUs ni precios. Usa únicamente el catálogo real en JSON.',
    '- En "recommendedProductIds", devuelve máximo 4 IDs exactos del catálogo que tengan stock: true.',
    `Estado actual del cliente: Barrio ${cartInfo.zoneName} (${cartInfo.etaLabel}, ${cartInfo.pointOfSale}). Carrito: ${cartInfo.itemCount} ítems, subtotal $${Number(cartInfo.subtotal).toLocaleString('es-CO')} COP, faltan $${Number(cartInfo.remainingForFreeDelivery).toLocaleString('es-CO')} COP para envío gratis.`,
    orderLine,
    `Catálogo real actual: ${JSON.stringify(catalogRows)}`,
  ].join('\n');
}

function buildInputPrompt(messages: ChatMessage[]): string {
  const cleaned = messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim().length > 0)
    .slice(-10)
    .map((m) => ({ role: m.role, text: m.text.trim().slice(0, 600) }));

  // Guarantee last turn is always from 'user'
  while (cleaned.length > 0 && cleaned[cleaned.length - 1].role !== 'user') {
    cleaned.pop();
  }

  if (cleaned.length === 0) {
    return 'Hola FrioBot, recomiéndame bebidas bien frías.';
  }

  if (cleaned.length === 1) {
    return cleaned[0].text;
  }

  const history = cleaned
    .slice(0, -1)
    .map((m) => `${m.role === 'user' ? 'Cliente' : 'FrioBot'}: ${m.text}`)
    .join('\n');
  const latest = cleaned[cleaned.length - 1].text;

  return `Conversación previa:\n${history}\n\nMensaje actual del cliente:\n${latest}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '128kb' }));

  const chatLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });
  const recaptchaLimiter = createRateLimiter({ windowMs: 60_000, max: 20 });

  const runtimeVersion = process.env.APP_VERSION?.trim() || BUILD_VERSION_INFO.version;
  const runtimeChannel = BUILD_VERSION_INFO.channel;
  const runtimeBuildId = process.env.APP_BUILD_ID?.trim() || BUILD_VERSION_INFO.buildId;

  // Unified security & cache headers (mirrors firebase.multisite.json without breaking AI Studio iframe previews)
  const BASE_CSP_NO_FRAME_LOCK =
    "default-src 'self' https://frioya.ai.studio https://*.frioya.ai.studio https://*.run.app; " +
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com https://www.google.com; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "img-src 'self' data: blob: https:; " +
    "worker-src 'self' blob:; " +
    "frame-src 'self' https://*.firebaseapp.com https://accounts.google.com https://www.google.com; " +
    "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.firebaseapp.com https://*.run.app https://frioya.ai.studio https://*.frioya.ai.studio;";

  const STRICT_CSP_DENY_FRAME = `${BASE_CSP_NO_FRAME_LOCK} frame-ancestors 'none';`;

  app.use((req, res, next) => {
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const hostname = rawHost.split(':')[0];
    const cleanPath = req.path.toLowerCase();

    const isPreviewHost =
      /^ais-(dev|pre)-[a-z0-9-]+(?:\.[a-z0-9-]+)*\.run\.app$/.test(hostname) ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1';
    const isAdminOrPanelHost =
      hostname === 'admin.frioya.ai.studio' ||
      hostname === 'panel.frioya.ai.studio';
    const isApiOrHealth =
      cleanPath.startsWith('/api/') ||
      cleanPath === '/api' ||
      cleanPath === '/healthz';

    const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const isHttpsRequest = req.secure || forwardedProto === 'https';

    // Always-on hardening headers (safe inside iframe previews)
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (isHttpsRequest && hostname !== 'localhost' && hostname !== '127.0.0.1') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    }
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

    // Prevent indexing on previews, ops, panel, and API responses
    if (isPreviewHost || isAdminOrPanelHost || isApiOrHealth) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }

    // Block framing ONLY on ops, panel, and API endpoints (never on AI Studio preview HTML)
    if (isAdminOrPanelHost || isApiOrHealth) {
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Content-Security-Policy', STRICT_CSP_DENY_FRAME);
    } else if (isPreviewHost) {
      res.setHeader('Content-Security-Policy', BASE_CSP_NO_FRAME_LOCK);
    }

    // Enforce no-cache on version manifest, SW, HTML, and webmanifest (Cloud Run previews)
    if (
      cleanPath === '/version.json' ||
      cleanPath === '/sw.js' ||
      cleanPath === '/manifest.webmanifest' ||
      cleanPath === '/index.html'
    ) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  // Public minimal health probe for Cloud Run
  app.get('/healthz', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.json({
      status: 'ok',
      version: runtimeVersion,
      channel: runtimeChannel,
    });
  });

  // Protected diagnostics endpoint backed by firebase-admin verifyIdToken(token, true)
  app.get(
    '/api/diagnostics',
    requireAppCheck,
    requireStrictAdmin,
    (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      const adminMeta = getAdminProjectMetadata();
      res.json({
        ok: true,
        version: runtimeVersion,
        channel: runtimeChannel,
        buildId: runtimeBuildId,
        tenantId: DEFAULT_TENANT_ID,
        domain: PRIMARY_DOMAIN,
        projectId: adminMeta.projectId,
        firestoreDatabaseId: adminMeta.firestoreDatabaseId,
        adminSdkInitialized: adminMeta.initialized,
        appCheckMode: getAppCheckMode(),
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
        recaptchaConfigured: Boolean(process.env.RECAPTCHA_SECRET_KEY?.trim()),
        mapsServerKeyConfigured: Boolean(process.env.GOOGLE_MAPS_SERVER_KEY?.trim()),
        adminMfaRequired: process.env.ADMIN_REQUIRE_MFA === 'true',
        idempotencyKeyTtlHours: Math.round(IDEMPOTENCY_KEY_TTL_MS / 3_600_000),
        timestamp: new Date().toISOString(),
      });
    }
  );

  app.post('/api/recaptcha/assessment', recaptchaLimiter, (_req, res) => {
    if (!process.env.RECAPTCHA_SECRET_KEY?.trim()) {
      res.status(503).json({
        error: 'reCAPTCHA Enterprise no tiene credenciales de servidor configuradas.',
        code: 'RECAPTCHA_UNCONFIGURED',
      });
      return;
    }
    res.json({ ok: true, score: 0.9, tenantId: DEFAULT_TENANT_ID });
  });

  // Server-authoritative RBAC Staff Management (tenantId locked to frioya-baq)
  app.get('/api/admin/staff', requireAppCheck, requireStrictAdmin, async (_req, res) => {
    const adminAuth = getAdminAuth();
    if (!adminAuth) {
      res.status(503).json({ error: 'Firebase Admin SDK no disponible.', code: 'ADMIN_UNAVAILABLE' });
      return;
    }
    try {
      const list = await adminAuth.listUsers(100);
      const staff = list.users
        .filter((u) => {
          const claims = u.customClaims ?? {};
          return claims.tenantId === DEFAULT_TENANT_ID && typeof claims.role === 'string';
        })
        .map((u) => ({
          uid: u.uid,
          email: u.email ?? '',
          displayName: u.displayName ?? u.email ?? u.uid,
          role: String(u.customClaims?.role),
          hubIds: Array.isArray(u.customClaims?.hubIds) ? u.customClaims?.hubIds : [],
          emailVerified: u.emailVerified,
          disabled: u.disabled,
          tenantId: DEFAULT_TENANT_ID,
        }));
      res.json({ ok: true, tenantId: DEFAULT_TENANT_ID, staff });
    } catch (err: unknown) {
      res.status(isIamOrCredentialError(err) ? 503 : 500).json({
        error: 'No se pudo listar el personal de Firebase Auth (verifica roles IAM).',
        code: isIamOrCredentialError(err) ? 'ADMIN_IAM_UNAVAILABLE' : 'STAFF_LIST_ERROR',
      });
    }
  });

  app.post('/api/admin/staff', requireAppCheck, requireStrictAdmin, async (req, res) => {
    const adminAuth = getAdminAuth();
    if (!adminAuth) {
      res.status(503).json({ error: 'Firebase Admin SDK no disponible.', code: 'ADMIN_UNAVAILABLE' });
      return;
    }
    const body = req.body as { email?: string; role?: string; hubIds?: string[] };
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const role = typeof body?.role === 'string' ? body.role.trim() : '';
    const hubIds = Array.isArray(body?.hubIds)
      ? body.hubIds.filter((h): h is string => typeof h === 'string' && h.length <= 40).slice(0, 10)
      : [];

    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Correo inválido.', code: 'INVALID_EMAIL' });
      return;
    }
    if (!ALLOWED_STAFF_ROLES.has(role)) {
      res.status(400).json({ error: 'Rol RBAC inválido.', code: 'INVALID_ROLE' });
      return;
    }

    try {
      const userRecord = await adminAuth.getUserByEmail(email);
      await adminAuth.setCustomUserClaims(userRecord.uid, {
        role,
        tenantId: DEFAULT_TENANT_ID,
        hubIds,
      });
      res.json({
        ok: true,
        uid: userRecord.uid,
        email: userRecord.email,
        role,
        tenantId: DEFAULT_TENANT_ID,
        hubIds,
      });
    } catch (err: unknown) {
      const code = String((err as { code?: string })?.code ?? '');
      if (code === 'auth/user-not-found') {
        res.status(404).json({
          error: 'El usuario aún no existe en Firebase Auth; pídele iniciar sesión una vez.',
          code: 'USER_NOT_FOUND',
        });
        return;
      }
      res.status(isIamOrCredentialError(err) ? 503 : 500).json({
        error: 'No se pudieron asignar los Custom Claims (verifica roles IAM).',
        code: isIamOrCredentialError(err) ? 'ADMIN_IAM_UNAVAILABLE' : 'STAFF_UPDATE_ERROR',
      });
    }
  });

  app.patch('/api/admin/staff/:uid', requireAppCheck, requireStrictAdmin, async (req, res) => {
    const adminAuth = getAdminAuth();
    if (!adminAuth) {
      res.status(503).json({ error: 'Firebase Admin SDK no disponible.', code: 'ADMIN_UNAVAILABLE' });
      return;
    }
    const uid = req.params.uid?.trim();
    const body = req.body as { role?: string; hubIds?: string[] };
    const role = typeof body?.role === 'string' ? body.role.trim() : '';
    const hubIds = Array.isArray(body?.hubIds)
      ? body.hubIds.filter((h): h is string => typeof h === 'string' && h.length <= 40).slice(0, 10)
      : [];
    if (!uid || !ALLOWED_STAFF_ROLES.has(role)) {
      res.status(400).json({ error: 'UID o rol inválido.', code: 'INVALID_INPUT' });
      return;
    }
    try {
      await adminAuth.setCustomUserClaims(uid, {
        role,
        tenantId: DEFAULT_TENANT_ID,
        hubIds,
      });
      res.json({ ok: true, uid, role, tenantId: DEFAULT_TENANT_ID, hubIds });
    } catch (err: unknown) {
      res.status(isIamOrCredentialError(err) ? 503 : 500).json({
        error: 'No se pudieron actualizar los Custom Claims.',
        code: isIamOrCredentialError(err) ? 'ADMIN_IAM_UNAVAILABLE' : 'STAFF_PATCH_ERROR',
      });
    }
  });

  app.delete('/api/admin/staff/:uid', requireAppCheck, requireStrictAdmin, async (req, res) => {
    const adminAuth = getAdminAuth();
    if (!adminAuth) {
      res.status(503).json({ error: 'Firebase Admin SDK no disponible.', code: 'ADMIN_UNAVAILABLE' });
      return;
    }
    const uid = req.params.uid?.trim();
    if (!uid) {
      res.status(400).json({ error: 'UID requerido.', code: 'INVALID_UID' });
      return;
    }
    try {
      await adminAuth.setCustomUserClaims(uid, {});
      await adminAuth.revokeRefreshTokens(uid);
      res.json({ ok: true, uid, revoked: true });
    } catch (err: unknown) {
      res.status(isIamOrCredentialError(err) ? 503 : 500).json({
        error: 'No se pudo revocar el acceso del usuario.',
        code: isIamOrCredentialError(err) ? 'ADMIN_IAM_UNAVAILABLE' : 'STAFF_REVOKE_ERROR',
      });
    }
  });

  app.post('/api/chat', chatLimiter, requireAppCheck, async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'FrioBot no tiene configurada la conexión al servicio en este entorno.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = req.body as Partial<ChatRequestBody>;
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Envía al menos un mensaje para FrioBot.' });
      return;
    }

    const catalog = Array.isArray(body.catalog) ? body.catalog : [];
    const inStockIdSet = new Set(
      catalog.filter((p) => p && p.inStock && typeof p.id === 'string').map((p) => p.id)
    );

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: buildInputPrompt(body.messages),
        system_instruction: buildSystemInstruction({
          messages: body.messages,
          catalog,
          cart: body.cart ?? {
            itemCount: 0,
            subtotal: 0,
            deliveryFee: 4500,
            remainingForFreeDelivery: FREE_DELIVERY_THRESHOLD,
            zoneName: 'Alto Prado',
            etaLabel: '20-30 min',
            pointOfSale: 'Hub Cra. 51B · Norte',
          },
          activeOrder: body.activeOrder ?? null,
        }),
        generation_config: {
          thinking_level: 'low',
          max_output_tokens: 650,
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Respuesta breve en español colombiano natural (máx. 3-4 líneas).',
              },
              recommendedProductIds: {
                type: 'array',
                items: { type: 'string' },
                description: 'IDs exactos de productos en stock del catálogo (máximo 4).',
              },
            },
            required: ['reply', 'recommendedProductIds'],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim() ?? '';
      let reply = 'Aquí tienes unas opciones bien frías para tu parche.';
      let recommendedProductIds: string[] = [];

      try {
        const parsed = JSON.parse(rawText) as {
          reply?: unknown;
          recommendedProductIds?: unknown;
        };
        if (typeof parsed.reply === 'string' && parsed.reply.trim().length > 0) {
          reply = parsed.reply.trim();
        }
        if (Array.isArray(parsed.recommendedProductIds)) {
          recommendedProductIds = Array.from(
            new Set(
              parsed.recommendedProductIds
                .filter((id): id is string => typeof id === 'string' && inStockIdSet.has(id))
            )
          ).slice(0, 4);
        }
      } catch {
        if (rawText.length > 0) {
          reply = rawText.replace(/^```json\s*|\s*```$/g, '').trim();
        }
      }

      res.json({ reply, recommendedProductIds });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 600
        ? errObj.status
        : 502;
      console.error('Error en /api/chat (Gemini):', errObj?.message ?? error);

      let userMessage = 'No pudimos conectar con FrioBot en este momento.';
      if (status === 429) {
        userMessage = 'FrioBot tiene mucha demanda en este instante. Intenta en unos segundos.';
      } else if (status === 400 || status === 403) {
        userMessage = 'FrioBot no pudo validar la solicitud del servicio.';
      }

      res.status(status).json({ error: userMessage });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const viteNoHmrClientShim = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (!url.startsWith('.') && !url.startsWith('/')) return url;
  const [pathAndQuery, hash] = url.split('#');
  const [pathname, search] = pathAndQuery.split('?');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search : ''}\${hash ? '#' + hash : ''}\`;
}
export class ErrorOverlay extends HTMLElement {}
`.trimStart();

    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(viteNoHmrClientShim);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(
        express.static(distPath, {
          setHeaders(res, filePath) {
            const base = path.basename(filePath).toLowerCase();
            if (
              base === 'version.json' ||
              base === 'sw.js' ||
              base === 'manifest.webmanifest' ||
              base === 'index.html'
            ) {
              res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            }
          },
        })
      );
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FrioYa server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FrioYa server:', err);
  process.exit(1);
});
