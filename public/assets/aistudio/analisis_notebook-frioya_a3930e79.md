
# Informe de Auditoría de Trazabilidad — FrioYa (`[https://frioya.ai.studio](https://frioya.ai.studio)`)

**Fecha de corte:** 28 de diciembre de 2026

**Objeto auditado:** Especificaciones, arquitectura y estado reportado de la PWA Q-Commerce **FrioYa** (tenant `frioya-baq`, versión `0.0.1-dev`, Build ID `dev-20261228173335-8b957544`).

Antes de entrar al análisis, conviene dejar constancia de dos hallazgos preliminares de alcance. Primero, la solicitud menciona **seis fuentes**, pero en el cuaderno adjunto solo constan **cinco fuentes** (`source: 1` a `source: 5`); por tanto, falta una sexta fuente (por ejemplo, bitácoras de pruebas, el repositorio, `firebase.multisite.json` o evidencia de despliegue) o no quedó cargada. Segundo, una verificación externa en búsqueda web no muestra indexación pública para `frioya.ai.studio` ni presencia comercial asociada en Barranquilla —coherente con una aplicación en fase `0.0.1-dev` alojada en vistas previas `ais-dev-*` / `ais-pre-*.run.app`—, donde las únicas coincidencias léxicas de «FrioYa» remiten a la firma española *Frigoríficos Oya, S.A.* en reportes portuarios históricos.

**Dictamen general de trazabilidad:** La arquitectura objetivo (aislamiento multi-tenant, versionado por `buildId`, multisite y transacciones atómicas) muestra una evolución coherente entre las especificaciones iniciales y la versión corregida. Sin embargo, **la trazabilidad de verificación es insuficiente para certificar un cierre apto para producción**: el documento más reciente declara ocho bloques como «Completado», pero no aporta artefactos auditables (commits, salida de `tsc --noEmit`, logs de pruebas unitarias, pruebas de emulador de reglas ni validación HTTP en vivo sobre `frioya.ai.studio`).

---

## 1. Inventario y Secuencia Evolutiva de las Fuentes

Las cinco fuentes disponibles reconstruyen un ciclo claro de iteración: desde un prompt base clonado de una arquitectura previa hasta el informe de corte de desarrollo del 28 de diciembre de 2026.

| ID | Documento / Contenido | Rol en la trazabilidad | Estado de versión | Anomalías estructurales |
| --- | --- | --- | --- | --- |
| **3** | *Prompt Maestro: Clonar y Refactorizar `admin` + `panel`* | Especificación base clonada de `admin.firsan.co` / `panel.firsan.co`; indica que `frioya-baq` «aún no existe» | Sin versionado `0.0.1-dev` ni `buildId` | **Secciones 2 y 5 ausentes** (salta de `1.` a `3.` y de `4.` a `6.`); fragmento incompleto

 |
| **4** | *Sistema de Versiones de FrioYa (Inicio en `0.0.1-dev`)* | Diseño funcional inicial de versionado | `0.0.1-dev` sin `buildId` | Propone leer `package.json` en runtime y guardar notas en `localStorage`; contradice fuentes posteriores

 |
| **2** | *Prompt de Implementación Corregida* | Especificación consolidada (arquitectura + versionado + seguridad + pruebas) | `0.0.1-dev` con `buildId` y `releases` en Firestore | Conserva etiquetas internas `[cite: 1, 2]` heredadas de una numeración previa de dos documentos

 |
| **5** | Diagrama ASCII de arquitectura | Síntesis visual del flujo build-time, API, `releases` y transacción atómica | `0.0.1-dev` con `buildId` | Trunca el ID de la BD Firestore (`ai-studio-lacavafra-...-563c6241f087`), omitiendo `df1d260e-a606-423b-98d7-563c62`

 |
| **1** | *Informe de Trazabilidad Técnica y de Producto* | Reporte de estado de corte (`2026-12-28`) con Build ID y módulos | `0.0.1-dev` (`dev-20261228173335-8b957544`) | Numeración rota (`3.` → `4.`–`11.` → `12.`–`13.`); todo aparece «Completado» sin enlaces a evidencia verificable

 |

La ausencia de la **sexta fuente** junto con el recorte de las secciones `2.` y `5.` en la Fuente 3 impide reconstruir íntegramente el contrato original de enrutamiento multisite, encabezados CSP y criterios de seguridad iniciales que se clonaron desde el proyecto origen. Asimismo, en la Fuente 1 la columna «Resultado / Evidencia» describe comportamientos esperados (p. ej., «Previene sobreventa en combos» o «Reglas en default deny activas y desplegadas»), pero carece de hashes de commit, registros CI/CD o reportes de prueba.

---

## 2. Matriz de Trazabilidad: Requisitos vs. Evidencia de Cierre

La siguiente matriz cruza los requisitos exigidos en las especificaciones (Fuentes 2, 3 y 4) contra lo reportado en el informe de corte (Fuente 1). Los estados distinguen entre **Confirmado documentalmente** (descrito como activo en la Fuente 1, aunque sin artefacto externo adjunto), **Parcial / Ambiguo** y **No evidenciado**.

| Dominio / Requisito | Exigencia clave | Evidencia en Fuente 1 | Estado de auditoría | Riesgo |
| --- | --- | --- | --- | --- |
| **Dominio principal `frioya.ai.studio`** | 3 superficies (`storefront`, `ops`, `panel`), bloqueo de `#admin`/`#panel` en prod y allowlist exacta en `domainRouting.ts` | Descrito en arquitectura; vistas previas activas en `ais-dev-*` y `ais-pre-*.run.app` | **Parcial** — no consta vinculación DNS, SSL ni prueba live de `frioya.ai.studio` | Alto

 |
| **Headers de seguridad multisite** | `X-Frame-Options: DENY`, `X-Robots-Tag: noindex`, `CSP`, `HSTS`, `COOP` y `Cache-Control` en `firebase.multisite.json` | Solo confirma `Cache-Control: no-cache, no-store, must-revalidate` para `public/version.json` en Hosting y Express | **Parcial** — no se confirma que Express replique headers de seguridad en previews (`#admin`/`#panel`) | Alto

 |
| **Versionado y `buildId`** | `scripts/generate-version.mjs` → `public/version.json` (`version`, `channel`, `channelLabel`, `releaseDate`, `buildId`, `tenantId`) + `src/generated/versionInfo.ts` | Reporta `dev-20261228173335-8b957544`, comparación exacta `!==` y exposición en Tienda, Ops, Panel y API | **Parcial** — falta muestra real del JSON publicado para confirmar `channelLabel` y `tenantId` | Medio

 |
| **Aislamiento de tenant (`frioya-baq`)** | Cero strings residuales (`firsan`, `La Cava Fría` en UI), prefijo `frioya_`, rutas `r/frioya-baq/...` y validación `tenantId == 'frioya-baq'` | Prefijo `frioya_`, rutas `r/` y `p/`, BD dedicada y colección `releases` aislada | **Parcial** — sin escaneo de repo (`grep`) ni confirmación de `tenantId` en la consulta pública `products` | Alto

 |
| **Backend Zero-Trust e IAM** | `verifyIdToken(token, true)`, `requireStrictAdmin`, `requireAppCheck` (`APP_CHECK_ENFORCEMENT`), rate limit y `/api/recaptcha/assessment` fail-closed | Reporta `firebase-admin` activo, 401 sin Bearer en `/api/diagnostics` y `/api/admin/staff`, `/healthz` público mínimo y sonda 503 de reCAPTCHA | **Parcial** — **`requireAppCheck` y rate limit no constan**; 503 en reCAPTCHA sugiere credenciales ausentes en dev | Crítico

 |
| **Autenticación `Panel` (Superadmin)** | `emailVerified`, `tenantId === 'frioya-baq'`, `auth_time <= 12h`, reautenticación y MFA | Reporta política estricta activa con «MFA opcional» | **Parcial** — MFA opcional deja una superficie sensible expuesta en un `projectId` compartido | Alto

 |
| **Reglas Firestore y Storage** | `default deny` en ambos; `storage.rules` con límite `≤ 5 MB` y validación de `tenantId` | Reporta `firestore.rules` desplegadas y corrección de `products` (`where('inStock', '==', true)`) | **Parcial** — **`storage.rules` desplegadas y límite ≤ 5 MB no constan** | Crítico

 |
| **Concurrencia atómica de pedidos** | `runTransaction` validando y descontando stock, componentes de combos/packs y depósitos retornables | Reporta `computeAtomicOrderDeductions` y `createOrderAtomicInFirestore` con `runTransaction` | **Confirmado documentalmente** — falta verificar si incluye `kardex`, recálculo de precios e índices | Medio

 |
| **Pagos e idempotencia** | Webhooks firmados, `Idempotency-Key` con expiración y recálculo total en servidor (precios, promos, envío, depósitos) | Sin mención de pasarela, firma de webhook, idempotencia ni recálculo en servidor | **No evidenciado** | Crítico

 |
| **Google Maps y geolocalización** | Persistir `place_id`; `lat/lng` geocodificado server-only con `expireAt ≤ 30 días` + SHA-256 | Solo menciona `place_id` en el módulo `crm` y GPS offline en `dispatch` | **Parcial** — no consta TTL ≤ 30 días, hash SHA-256 ni geocoding server-only | Alto

 |
| **Cumplimiento legal Colombia** | Habeas Data (Ley 1581 de 2012), T&C y validación `+18` | Menciona verificación `+18` en storefront y badge `+18` en inventario | **Parcial** — no constan política de datos, autorización expresa, T&C ni verificación en entrega | Alto

 |
| **Módulos Ops, Panel e IA (`FrioBot`)** | 9 módulos Ops, 4 secciones Panel, microkernel CRM, GPS IndexedDB offline y rewrite `/api/ai/**` | Enumera los 9 módulos + 4 secciones + `FrioBot` en tienda | **Parcial** — sin trazabilidad de `FrioBot` (modelo, guardrails `+18`, costos/cuotas), margen `27%` ni uso real vs. demo | Medio

 |
| **Suite de pruebas y criterios de cierre** | `tsc --noEmit`, 5 bloques unitarios (`domainRouting`, RBAC, semver/buildId, SLA/atómica, App Check), emulador Firestore/Storage cross-tenant y `npm run build` | Ningún resultado ni conteo de pruebas adjunto | **No evidenciado** | Crítico

 |

---

## 3. Contradicciones, Deriva Documental y Verificación Externa (2026)

### Contradicciones y deriva interna entre las fuentes

| Tema | Versión anterior / divergente | Versión consolidada / corte `2026-12-28` | Impacto en trazabilidad |
| --- | --- | --- | --- |
| **Lectura de versión en backend** | Express (`/healthz`, `/api/diagnostics`) lee `package.json` directamente en runtime | Generación en `prebuild` (`scripts/generate-version.mjs` → `src/generated/versionInfo.ts` + `public/version.json`) | Riesgo de regresión si quedan lecturas residuales de `package.json` en Cloud Run

 |
| **Persistencia de historial de versiones** | «Persistir solo en Firestore (descartado)»; usa `localStorage` (`frioya_version_registry_v1`) como registro | Colección Firestore `releases` aislada a `frioya-baq` (escritura `admin`), `localStorage` solo caché | Cambio de decisión no documentado en un ADR formal

 |
| **Detección de nueva versión PWA** | Sin `buildId` en `/version.json` ni en `AppVersionInfo` | `buildId` obligatorio con comparación exacta `remote.buildId !== local.buildId || remote.version !== local.version` | Si un cliente conserva el esquema antiguo de la Fuente 4, no detecta redeploys `0.0.1-dev`

 |
| **Etiqueta visible de canal** | Fuente 4 alterna entre `v0.0.1-dev · Dev` y `v0.0.1-dev · Desarrollo` | Fuente 1 y 2 fijan `v0.0.1-dev · Dev` en tienda y chip `DEV` en Ops | Inconsistencia menor de UI/copy en QA

 |
| **Umbral de SLA** | SLA objetivo de negocio: **15–35 minutos** (Fuentes 1 y 3) | Tablero KPI `home`: **SLA ≤ 30 min** (Fuentes 1 y 2) | Brecha de 5 min sin definir si ≤ 30 min es meta interna y 35 min es promesa al cliente

 |
| **Datos productivos vs. demo** | Módulos Ops y CRM listados como implementados en tiempo real | La primera clave local documentada es **`frioya_demo_state_v1`** | Sugiere persistencia local o datos simulados coexistiendo con Firestore; exige aclarar qué módulos leen datos reales

 |
| **Identidad heredada (`La Cava Fría`)** | Solo `metadata.json` debía conservar el nombre antiguo por restricción de plataforma | La base Firestore nombrada dedicada también se llama **`ai-studio-lacavafra-df1d260e-a606-423b-98d7-563c6241f087`** | Deuda nominal permanente no prevista en las Fuentes 2 y 3 (aislada por tenant, pero conviene registrarla explícitamente)

 |
| **Consulta pública `products`** | Estándar Zero-Trust exige validar `tenantId == 'frioya-baq'` en consultas y reglas | Fuente 1 reporta únicamente `where('inStock', '==', true)` | Verificar si la regla y query añaden filtro `tenantId` aunque la BD nombrada sea dedicada

 |

Adicionalmente, el parámetro de **margen bruto estimado (27%)** reportado en `AnalyticsTab` carece de trazabilidad hacia costos reales por SKU, lo que sugiere que probablemente opere como una constante estimada mientras se completa la integración de compras y proveedores. Tampoco se documenta cómo `DispatchTab` asigna pedidos si los radios dinámicos (2–5 km) de los tres dark stores (**Alto Prado**, **Buenavista** y **Riomar**) se solapan, ni bajo qué prefijo `frioya_` se crea la base IndexedDB del búfer GPS offline.

### Verificación técnica y regulatoria vigente (diciembre de 2026)

* **Ejecución nativa de TypeScript en Node.js 22 (Cloud Run):** La Fuente 1 reporta un arranque limpio mediante `NODE_ENV=production node server.ts` tras añadir extensiones `.ts` explícitas. Según la documentación actual de Node.js, la rama **22 LTS** (con soporte activo hasta abril de 2027) ejecuta `.ts` sin *flags* desde la versión **22.18.0** (versiones previas requieren `--experimental-strip-types`), pero **solo borra sintaxis *erasable***: si `server.ts` o cualquier módulo importado usa `enum`, *parameter properties* o `namespace` con código en runtime, el contenedor fallará al iniciar. Tampoco realiza comprobación de tipos en ejecución, por lo que `tsc --noEmit` en CI sigue siendo indispensable. Además, las fuentes no especifican la versión exacta (`node -v`) fijada en la imagen de Cloud Run.


* **Precedencia SemVer 2.0.0:** Conforme al estándar SemVer 2.0.0, una versión *pre-release* en serie cero (`0.0.1-dev`) tiene menor precedencia que `1.0.0`, `1.1.0` y `1.2.0`. Esto confirma que la decisión de la Fuente 2 y la Fuente 1 de comparar por desigualdad exacta (`!==`) en lugar de `semver.gt` es técnicamente acertada, aunque mantener `1.0.0–1.2.0` como histórico debajo de `0.0.1-dev` suele confundir a herramientas externas de *changelog* o auditoría si no se documenta explícitamente que corresponden al historial previo heredado.


* **Marco regulatorio en Colombia (privacidad, alcohol y comercio electrónico):** La **Ley 1581 de 2012** sigue vigente hoy, pero en agosto–septiembre de 2026 se radicó el **Proyecto de Ley Estatutaria 282 de 2026 Cámara (`P.L.E. 282-2026SC`)**, actualmente en trámite legislativo (requiere cuatro debates y control previo de constitucionalidad). Ese proyecto propone clasificar expresamente los **datos de geolocalización** y la biometría de identificación como **datos sensibles**, exigir evaluaciones de impacto, notificación de incidentes, Oficial de Protección de Datos en ciertos supuestos y elevar el tope sancionatorio hasta **10.000 SMMLV o el 5% de los ingresos operacionales**. Aunque aún no entra en vigor, refuerza la pertinencia de auditar la retención de `lat/lng` (`expireAt ≤ 30 días` + SHA-256) y el tracking GPS de riders exigidos en la Fuente 2. Para venta y entrega de licores en línea, el marco vigente exige además: advertencia expresa de prohibición de venta a menores en toda publicidad/catálogo web (**Ley 124 de 1994, art. 3**), verificación de edad en las **entregas a domicilio** bajo responsabilidad del establecimiento (**Decreto 120 de 2010, par. 1 art. 1**) e identificación plena del proveedor —razón social, NIT, dirección, teléfono y correo— junto con condiciones claras previas a la compra (**Ley 1480 de 2011, art. 50**). Ninguna de estas tres obligaciones operativas consta documentada en el informe de trazabilidad actual.



---

## 4. Plan Priorizado de Cierre de Brechas

**Prioridad P0 — Bloqueantes antes de habilitar tráfico real en `frioya.ai.studio`**

* **Adjuntar evidencia ejecutable de pruebas y cierre:** Publicar resultados de `tsc --noEmit`, las 5 suites unitarias exigidas (`domainRouting`, RBAC/strictAuth, semver/`buildId`, SLA/transacción atómica y App Check) y las pruebas en emulador de `firestore.rules` y `storage.rules` verificando el rechazo a un usuario autenticado de otro tenant.


* **Cerrar capa de seguridad en backend y `storage.rules`:** Confirmar el despliegue de `storage.rules` (límite `≤ 5 MB`, ruta `r/frioya-baq/...`), activar y verificar `APP_CHECK_ENFORCEMENT` en modo explícito, habilitar *rate limit*, validar credenciales de `/api/recaptcha/assessment` (confirmando que el `503` solo ocurra por fallo controlado) y exigir **MFA obligatorio** para el rol `admin` en `panel.frioya.ai.studio`.


* **Validar seguridad de pagos y recálculo server-side:** Documentar la pasarela elegida, verificación de firma de webhooks, expiración de `Idempotency-Key` y comprobación de que precios, combos, recargos dinámicos, envío y depósitos retornables se recalculan íntegramente en servidor dentro de la transacción.


* **Replicar headers de seguridad en Cloud Run / Express:** Comprobar con inspección HTTP en `ais-pre-*` y `frioya.ai.studio` que los endpoints y rutas `#admin`/`#panel` entreguen `X-Frame-Options: DENY`, `X-Robots-Tag: noindex`, `CSP`, `HSTS` y `Cache-Control: no-cache` en `index.html`, `sw.js`, `manifest.webmanifest` y `version.json`, además de confirmar DNS y binding multisite en `firebase.multisite.json`.



**Prioridad P1 — Pre-piloto operativo en Barranquilla**

* **Auditar separación real vs. demo y consultas multi-tenant:** Inventariar qué módulos siguen leyendo `frioya_demo_state_v1` frente a Firestore en vivo, verificar el filtro `tenantId == 'frioya-baq'` en la consulta pública `products` y en todas las reglas, y correr un escaneo automatizado contra strings residuales (`firsan`, `La Cava Fría` en UI/SW/correos).


* **Asegurar trazabilidad de `FrioBot` y geocodificación:** Documentar modelo, *rate limit*, protección App Check y guardrails `+18` bajo `/api/ai/**`; confirmar que `lat/lng` viva únicamente en servidor con `expireAt ≤ 30 días` + SHA-256 (preparando el cumplimiento frente al `P.L.E. 282-2026SC` en trámite).


* **Incorporar controles legales de venta de alcohol y e-commerce en Colombia:** Incorporar en UI, checkout y flujo del rider (`DispatchTab`) las advertencias de la Ley 124 de 1994, la verificación obligatoria de edad en entrega (Decreto 120 de 2010), los datos societarios exigidos por la Ley 1480 de 2011 (art. 50) y la autorización de Habeas Data bajo la Ley 1581 de 2012.
* **Fijar versión de Node 22 y política de SLA:** Fijar explícitamente `>= 22.18.0` en el `Dockerfile` / runtime de Cloud Run (prohibiendo sintaxis no-*erasable* en `server.ts` y dependencias) y reconciliar formalmente el SLA comercial (**15–35 min**) frente a la alerta interna (**≤ 30 min**), junto con la regla de desempate entre los dark stores Alto Prado, Buenavista y Riomar.



**Prioridad P2 — Higiene documental y gobernanza de auditoría**

* **Incorporar la sexta fuente faltante y formalizar un ADR:** Anexar la fuente omitida al cuaderno, corregir la numeración de la Fuente 1 y las citas internas `[cite: 1, 2]` de la Fuente 2, y registrar en un ADR breve por qué se mantienen `metadata.json` (`La Cava Fría`), la BD `ai-studio-lacavafra-...` y las notas `1.0.0–1.2.0` bajo `0.0.1-dev`.


* **Estandarizar salida de `/version.json` y etiqueta de canal:** Validar en vivo el payload completo (`version`, `channel`, `channelLabel`, `releaseDate`, `buildId`, `tenantId`) y unificar la etiqueta visible de la tienda (`v0.0.1-dev · Dev`).


