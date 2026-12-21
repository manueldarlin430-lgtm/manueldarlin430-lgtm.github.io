import type {
  ModelBridgeAttemptRecord,
  ModelBridgeFallbackEvent,
  ModelBridgeProviderStatus,
  ModelBridgeSelfTestResult,
  ModelBridgeTaskId,
  NexoProject,
} from '../types';
import { buildPollinationsUrl } from './pollinationsEngine';

export interface ModelBridgeProviderDef {
  id: string;
  task: ModelBridgeTaskId;
  name: string;
  providerFamily: string;
  costLabel: string;
  modelHint: string;
  isOfflineLocal: boolean;
  requiresServerKey: boolean;
  requiresCardOrBilling: boolean;
  liveTestableInBrowser: boolean;
  detail: string;
  activateRequirement: string;
}

export const MODEL_BRIDGE_TASKS: { id: ModelBridgeTaskId; label: string; shortLabel: string }[] = [
  { id: 'texto', label: 'Guion y texto', shortLabel: 'Texto' },
  { id: 'imagen', label: 'Imágenes y storyboard', shortLabel: 'Imagen' },
  { id: 'voz', label: 'Voz y narración', shortLabel: 'Voz' },
  { id: 'musica', label: 'Música y ambiente', shortLabel: 'Música' },
  { id: 'video', label: 'Video y animación', shortLabel: 'Video' },
];

export const MODEL_BRIDGE_STATUS_META: Record<
  ModelBridgeProviderStatus,
  { label: string; tone: 'emerald' | 'amber' | 'rose' | 'slate' }
> = {
  conectado_probado: { label: 'Conectado / probado', tone: 'emerald' },
  preparado: { label: 'No conectado — pendiente de proveedor/clave del servidor', tone: 'amber' },
  bloqueado_pago: { label: 'Bloqueado (pago)', tone: 'rose' },
  no_disponible: { label: 'No disponible', tone: 'slate' },
};

/**
 * Catálogo honesto de conectores gratuitos y locales.
 * Ningún conector almacena, pide ni envía claves desde el navegador.
 * Ningún conector externo se marca como «conectado_probado» por defecto.
 */
export const MODEL_BRIDGE_CATALOG: ModelBridgeProviderDef[] = [
  // TEXTO / GUION
  {
    id: 'groq-free',
    task: 'texto',
    name: 'Groq (capa gratuita)',
    providerFamily: 'Groq',
    costLabel: 'Gratis',
    modelHint: 'llama-3.1-8b-instant (sin facturación)',
    isOfflineLocal: false,
    requiresServerKey: true,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'Conector preparado para borradores rápidos de guion, diálogos y escaletas.',
    activateRequirement: 'Configurar acceso gratuito de Groq solo en servidor propio (nunca en el navegador) y verificar límite sin tarjeta.',
  },
  {
    id: 'openrouter-free',
    task: 'texto',
    name: 'OpenRouter (modelos :free)',
    providerFamily: 'OpenRouter',
    costLabel: 'Gratis',
    modelHint: 'meta-llama/llama-3.1-8b-instruct:free',
    isOfflineLocal: false,
    requiresServerKey: true,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'Solo permite modelos terminados en «:free». FREE TIER GUARD bloquea cualquier modelo sin esa etiqueta.',
    activateRequirement: 'Proxy en servidor que exija sufijo «:free» y mantenga el acceso fuera del cliente.',
  },
  {
    id: 'cloudflare-ai-text',
    task: 'texto',
    name: 'Cloudflare Workers AI (texto)',
    providerFamily: 'Cloudflare Workers AI',
    costLabel: 'Gratis',
    modelHint: '@cf/meta/llama-3.1-8b-instruct',
    isOfflineLocal: false,
    requiresServerKey: true,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'Conector preparado para generación de texto dentro de la cuota gratuita diaria.',
    activateRequirement: 'Publicar un Worker de servidor con cuota gratuita activa, sin añadir método de pago.',
  },
  {
    id: 'gemini-text',
    task: 'texto',
    name: 'Gemini (texto)',
    providerFamily: 'Gemini',
    costLabel: 'Gratis',
    modelHint: 'gemini-flash (solo capa gratuita)',
    isOfflineLocal: false,
    requiresServerKey: true,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'Conector preparado como una opción más dentro del puente multiproveedor.',
    activateRequirement: 'Usar únicamente en ruta de servidor con cuota gratuita verificada y sin facturación activa.',
  },
  {
    id: 'local-rules',
    task: 'texto',
    name: 'Modo local sin conexión (motor NexoVerse)',
    providerFamily: 'Local',
    costLabel: 'Gratis',
    modelHint: 'Plantillas y reglas del proyecto',
    isOfflineLocal: true,
    requiresServerKey: false,
    requiresCardOrBilling: false,
    liveTestableInBrowser: true,
    detail: 'Redacta estructura, continuidad, calidad y guion base localmente sin internet ni claves.',
    activateRequirement: 'Ninguno. Disponible ahora mismo en este dispositivo.',
  },

  // IMAGEN
  {
    id: 'pollinations-free',
    task: 'imagen',
    name: 'Pollinations — Imágenes',
    providerFamily: 'Pollinations',
    costLabel: 'Gratis',
    modelHint: 'image.pollinations.ai (sin clave ni tarjeta)',
    isOfflineLocal: false,
    requiresServerKey: false,
    requiresCardOrBilling: false,
    liveTestableInBrowser: true,
    detail: 'Conectado, gratis, sin clave ni tarjeta. Genera imágenes reales directo desde el navegador con estilo fijo, ficha de personaje y semilla fija.',
    activateRequirement: 'Ninguno. Funciona en vivo desde el navegador y en sitios estáticos gratuitos (GitHub Pages).',
  },
  {
    id: 'cloudflare-ai-img',
    task: 'imagen',
    name: 'Cloudflare Workers AI (imagen)',
    providerFamily: 'Cloudflare Workers AI',
    costLabel: 'Gratis',
    modelHint: '@cf/stabilityai/stable-diffusion-xl-base-1.0',
    isOfflineLocal: false,
    requiresServerKey: true,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'Conector preparado para imágenes de referencia dentro de la cuota gratuita.',
    activateRequirement: 'Worker de servidor sin tarjeta configurada; si se agota la cuota, salta al modo local.',
  },
  {
    id: 'comfyui-local',
    task: 'imagen',
    name: 'ComfyUI local (imagen)',
    providerFamily: 'ComfyUI',
    costLabel: 'Gratis',
    modelHint: 'Flujo local SDXL / Flux ligero',
    isOfflineLocal: true,
    requiresServerKey: false,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'Conector preparado para generar imágenes en tu propia computadora sin nube ni pagos.',
    activateRequirement: 'Ejecutar ComfyUI en tu equipo local con un flujo gratuito compatible y enlazar el puente local.',
  },
  {
    id: 'gemini-img',
    task: 'imagen',
    name: 'Gemini (imagen)',
    providerFamily: 'Gemini',
    costLabel: 'Gratis',
    modelHint: 'Solo cuota gratuita verificada',
    isOfflineLocal: false,
    requiresServerKey: true,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'Conector preparado y desactivado hoy para evitar cualquier consumo inesperado.',
    activateRequirement: 'Confirmar acceso gratuito real en servidor sin facturación antes de habilitarlo.',
  },
  {
    id: 'local-visual',
    task: 'imagen',
    name: 'Modo local sin conexión (cuadros del proyecto)',
    providerFamily: 'Local',
    costLabel: 'Gratis',
    modelHint: 'Galería local y subida manual',
    isOfflineLocal: true,
    requiresServerKey: false,
    requiresCardOrBilling: false,
    liveTestableInBrowser: true,
    detail: 'Conserva y muestra tus ilustraciones actuales y las que importes desde tu dispositivo.',
    activateRequirement: 'Ninguno. Funciona sin conexión y sin claves.',
  },

  // VOZ
  {
    id: 'web-speech',
    task: 'voz',
    name: 'Web Speech (voz del navegador)',
    providerFamily: 'Web Speech',
    costLabel: 'Gratis',
    modelHint: 'speechSynthesis local del sistema',
    isOfflineLocal: true,
    requiresServerKey: false,
    requiresCardOrBilling: false,
    liveTestableInBrowser: true,
    detail: 'Lee diálogos reales en español con las voces instaladas en tu dispositivo. Se puede probar en vivo aquí.',
    activateRequirement: 'Ninguno. Requiere un navegador con síntesis de voz y una voz instalada.',
  },
  {
    id: 'murf-trial',
    task: 'voz',
    name: 'Murf (modo prueba gratuito)',
    providerFamily: 'Murf',
    costLabel: 'Gratis',
    modelHint: 'Solo minutos de prueba sin tarjeta',
    isOfflineLocal: false,
    requiresServerKey: true,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'No conectado — pendiente de proveedor/clave del servidor. Solo para prueba gratuita sin tarjeta; si pide pago, FREE TIER GUARD lo bloquea y usa Web Speech.',
    activateRequirement: 'Conectar desde servidor solo si hay prueba gratuita real sin tarjeta; sin clave ni pagos en el navegador.',
  },

  // MUSICA
  {
    id: 'musicgen-local',
    task: 'musica',
    name: 'MusicGen local',
    providerFamily: 'MusicGen',
    costLabel: 'Gratis',
    modelHint: 'Instancia local open-source',
    isOfflineLocal: true,
    requiresServerKey: false,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'Conector preparado para generar pistas instrumentales en tu propia PC sin licencias de pago.',
    activateRequirement: 'Instalar MusicGen localmente en tu computadora y enlazar la ruta local gratuita.',
  },
  {
    id: 'webaudio-local',
    task: 'musica',
    name: 'Modo local sin conexión (WebAudio)',
    providerFamily: 'Local',
    costLabel: 'Gratis',
    modelHint: 'Síntesis local de ambiente y efectos',
    isOfflineLocal: true,
    requiresServerKey: false,
    requiresCardOrBilling: false,
    liveTestableInBrowser: true,
    detail: 'Genera tonos suaves, campanas y ambiente en el navegador sin enviar nada a servidores.',
    activateRequirement: 'Ninguno. Disponible en navegadores con WebAudio.',
  },

  // VIDEO
  {
    id: 'comfyui-video-local',
    task: 'video',
    name: 'ComfyUI local (video)',
    providerFamily: 'ComfyUI',
    costLabel: 'Gratis',
    modelHint: 'Flujo local de clips cortos',
    isOfflineLocal: true,
    requiresServerKey: false,
    requiresCardOrBilling: false,
    liveTestableInBrowser: false,
    detail: 'Conector preparado para animar planos cortos en tu equipo local con hardware propio.',
    activateRequirement: 'ComfyUI encendido localmente con nodos gratuitos de video.',
  },
  {
    id: 'local-cinema',
    task: 'video',
    name: 'Modo local sin conexión (NEXO CINEMA)',
    providerFamily: 'Local',
    costLabel: 'Gratis',
    modelHint: 'Animación Canvas + ritmo visual 2–3 s',
    isOfflineLocal: true,
    requiresServerKey: false,
    requiresCardOrBilling: false,
    liveTestableInBrowser: true,
    detail: 'Reproduce tus cuadros con paneo, zoom, subtítulos y cortes cada 2–3 segundos sin pagos.',
    activateRequirement: 'Ninguno. Funciona localmente en tu navegador.',
  },
];

export const DEFAULT_FALLBACK_ORDER: Record<ModelBridgeTaskId, string[]> = {
  texto: ['groq-free', 'openrouter-free', 'cloudflare-ai-text', 'gemini-text', 'local-rules'],
  imagen: ['pollinations-free', 'cloudflare-ai-img', 'comfyui-local', 'gemini-img', 'local-visual'],
  voz: ['web-speech', 'murf-trial'],
  musica: ['musicgen-local', 'webaudio-local'],
  video: ['comfyui-video-local', 'local-cinema'],
};

export interface FreeTierCandidate {
  id?: string;
  name: string;
  providerFamily?: string;
  modelId?: string;
  requiresBilling?: boolean;
  requiresCard?: boolean;
  estimatedCostUsd?: number;
}

export interface FreeTierGuardResult {
  allowed: boolean;
  code: 'OK_FREE' | 'BLOCK_BILLING' | 'BLOCK_CARD' | 'BLOCK_COST' | 'BLOCK_OPENROUTER_NON_FREE' | 'BLOCK_PAID_MODEL';
  reason: string;
}

const PAID_KEYWORDS = [
  'paid',
  'billing',
  'pro-paid',
  'enterprise',
  'credit-card',
  'tarjeta',
  'suscripcion',
  'suscripción',
  'gpt-4o',
  'gpt-4-turbo',
  'claude-3-opus',
  'claude-sonnet-4',
  'sora',
  'runway-paid',
];

/**
 * FREE TIER GUARD: bloquea cualquier uso de pago, tarjeta o modelo comercial sin etiqueta gratuita.
 */
export function checkFreeTierGuard(candidate: FreeTierCandidate): FreeTierGuardResult {
  if (candidate.requiresBilling) {
    return {
      allowed: false,
      code: 'BLOCK_BILLING',
      reason: `Bloqueado por FREE TIER GUARD: «${candidate.name}» requiere facturación activa.`,
    };
  }
  if (candidate.requiresCard) {
    return {
      allowed: false,
      code: 'BLOCK_CARD',
      reason: `Bloqueado por FREE TIER GUARD: «${candidate.name}» pide tarjeta de crédito.`,
    };
  }
  if (typeof candidate.estimatedCostUsd === 'number' && candidate.estimatedCostUsd > 0) {
    return {
      allowed: false,
      code: 'BLOCK_COST',
      reason: `Bloqueado por FREE TIER GUARD: «${candidate.name}» tiene costo estimado de $${candidate.estimatedCostUsd.toFixed(4)} USD.`,
    };
  }

  const family = (candidate.providerFamily || '').toLowerCase();
  const modelId = (candidate.modelId || '').trim().toLowerCase();
  const haystack = `${candidate.name} ${modelId}`.toLowerCase();

  if ((family.includes('openrouter') || haystack.includes('openrouter')) && modelId && !modelId.endsWith(':free')) {
    return {
      allowed: false,
      code: 'BLOCK_OPENROUTER_NON_FREE',
      reason: `Bloqueado por FREE TIER GUARD: el modelo de OpenRouter «${candidate.modelId}» no termina en «:free».`,
    };
  }

  if (!modelId.endsWith(':free')) {
    const matched = PAID_KEYWORDS.find((kw) => haystack.includes(kw));
    if (matched) {
      return {
        allowed: false,
        code: 'BLOCK_PAID_MODEL',
        reason: `Bloqueado por FREE TIER GUARD: «${candidate.name}» coincide con un patrón de pago (${matched}).`,
      };
    }
  }

  return {
    allowed: true,
    code: 'OK_FREE',
    reason: `Permitido: «${candidate.name}» cumple modo gratuito sin tarjeta ni facturación.`,
  };
}

export function getProviderById(id: string): ModelBridgeProviderDef | undefined {
  return MODEL_BRIDGE_CATALOG.find((p) => p.id === id);
}

export function getTaskProviders(task: ModelBridgeTaskId): ModelBridgeProviderDef[] {
  return MODEL_BRIDGE_CATALOG.filter((p) => p.task === task);
}

export function getTaskOrder(project: NexoProject | undefined, task: ModelBridgeTaskId): string[] {
  const validIds = getTaskProviders(task).map((p) => p.id);
  const saved = project?.modelBridgeFallbackOrder?.[task];
  if (!saved || saved.length === 0) {
    return DEFAULT_FALLBACK_ORDER[task].filter((id) => validIds.includes(id));
  }
  const filtered = saved.filter((id) => validIds.includes(id));
  const missing = validIds.filter((id) => !filtered.includes(id));
  return [...filtered, ...missing];
}

export function moveProviderInOrder(
  order: string[],
  providerId: string,
  direction: 'up' | 'down'
): string[] {
  const idx = order.indexOf(providerId);
  if (idx === -1) return order;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= order.length) return order;
  const next = [...order];
  const [item] = next.splice(idx, 1);
  next.splice(targetIdx, 0, item);
  return next;
}

/**
 * Devuelve el estado honesto actual de un proveedor en ESTA sesión.
 * Nunca afirma «conectado_probado» salvo que una prueba gratuita real haya tenido éxito en esta sesión.
 */
export function resolveHonestProviderStatus(
  provider: ModelBridgeProviderDef,
  sessionVerifiedIds: ReadonlySet<string>,
  attempts?: Record<string, ModelBridgeAttemptRecord>
): ModelBridgeProviderStatus {
  const guard = checkFreeTierGuard({
    id: provider.id,
    name: provider.name,
    providerFamily: provider.providerFamily,
    requiresBilling: provider.requiresCardOrBilling,
    requiresCard: provider.requiresCardOrBilling,
    estimatedCostUsd: 0,
  });
  if (!guard.allowed) return 'bloqueado_pago';

  if (sessionVerifiedIds.has(provider.id)) return 'conectado_probado';

  const lastAttempt = attempts?.[provider.id];
  if (lastAttempt?.status === 'no_disponible') return 'no_disponible';

  return 'preparado';
}

export interface RouteSimulationOptions {
  /** IDs que deben fallar o simular límite alcanzado en esta ejecución */
  failedOrLimitedIds?: string[];
  /** Razón personalizada por proveedor */
  failureReasons?: Record<string, string>;
  /** Proveedores realmente verificados en esta sesión */
  sessionVerifiedIds?: ReadonlySet<string>;
  /** Permite incluir un candidato externo (p. ej. de pago) para probar el Guard */
  forceUnverifiedExternalFail?: boolean;
  nowIso?: string;
}

export interface RouteResult {
  task: ModelBridgeTaskId;
  selectedProvider: ModelBridgeProviderDef | null;
  usedFallback: boolean;
  fallbackEvents: ModelBridgeFallbackEvent[];
  summary: string;
}

/**
 * FALLBACK ROUTER: recorre el orden de respaldo de la tarea, omite bloqueados por pago
 * o con error/límite, y registra cada cambio automático hacia el siguiente gratuito o local.
 */
export function routeWithFallback(
  project: NexoProject | undefined,
  task: ModelBridgeTaskId,
  options: RouteSimulationOptions = {}
): RouteResult {
  const order = getTaskOrder(project, task);
  const failedSet = new Set(options.failedOrLimitedIds || []);
  const sessionVerified = options.sessionVerifiedIds || new Set<string>();
  const nowIso = options.nowIso || new Date().toISOString();
  const forceExternalFail = options.forceUnverifiedExternalFail ?? true;

  const events: ModelBridgeFallbackEvent[] = [];
  let pendingFailure: { provider: ModelBridgeProviderDef; reason: string } | null = null;

  for (const id of order) {
    const provider = getProviderById(id);
    if (!provider) continue;

    const guard = checkFreeTierGuard({
      id: provider.id,
      name: provider.name,
      providerFamily: provider.providerFamily,
      requiresBilling: provider.requiresCardOrBilling,
      requiresCard: provider.requiresCardOrBilling,
      estimatedCostUsd: 0,
    });

    if (!guard.allowed) {
      pendingFailure = { provider, reason: guard.reason };
      continue;
    }

    if (failedSet.has(provider.id)) {
      pendingFailure = {
        provider,
        reason:
          options.failureReasons?.[provider.id] ||
          'Límite gratuito alcanzado o error temporal en el proveedor.',
      };
      continue;
    }

    if (!provider.liveTestableInBrowser && !sessionVerified.has(provider.id) && forceExternalFail) {
      pendingFailure = {
        provider,
        reason: provider.isOfflineLocal
          ? 'Servicio local en PC aún no verificado en esta sesión.'
          : 'Conector preparado (sin conexión real en servidor en esta sesión).',
      };
      continue;
    }

    if (pendingFailure) {
      events.push({
        id: `fb-${task}-${Date.now()}-${events.length}`,
        date: nowIso,
        task,
        fromProviderId: pendingFailure.provider.id,
        fromProviderName: pendingFailure.provider.name,
        toProviderId: provider.id,
        toProviderName: provider.name,
        reason: pendingFailure.reason,
      });
    }

    return {
      task,
      selectedProvider: provider,
      usedFallback: events.length > 0,
      fallbackEvents: events,
      summary:
        events.length > 0
          ? `Respaldo automático: pasó de «${pendingFailure?.provider.name}» a «${provider.name}».`
          : `Atendido directamente por «${provider.name}» (gratis).`,
    };
  }

  return {
    task,
    selectedProvider: null,
    usedFallback: false,
    fallbackEvents: events,
    summary: `Ningún proveedor gratuito estuvo disponible para ${task}.`,
  };
}

/**
 * Pruebas internas visibles de FREE TIER GUARD, FALLBACK ROUTER y honestidad de estados.
 */
export function runModelBridgeSelfTests(project?: NexoProject): ModelBridgeSelfTestResult[] {
  const paidCheck = checkFreeTierGuard({
    name: 'Modelo Comercial Pro',
    modelId: 'openai/gpt-4o',
    requiresBilling: true,
    requiresCard: true,
    estimatedCostUsd: 0.01,
  });

  const openRouterPaidCheck = checkFreeTierGuard({
    name: 'OpenRouter sin :free',
    providerFamily: 'OpenRouter',
    modelId: 'anthropic/claude-3.5-sonnet',
    requiresBilling: false,
    requiresCard: false,
    estimatedCostUsd: 0,
  });

  const openRouterFreeCheck = checkFreeTierGuard({
    name: 'OpenRouter :free',
    providerFamily: 'OpenRouter',
    modelId: 'meta-llama/llama-3.1-8b-instruct:free',
    requiresBilling: false,
    requiresCard: false,
    estimatedCostUsd: 0,
  });

  const fallbackResult = routeWithFallback(project, 'texto', {
    failedOrLimitedIds: ['groq-free'],
    failureReasons: { 'groq-free': 'Límite gratuito simulado (429).' },
    forceUnverifiedExternalFail: true,
    nowIso: new Date().toISOString(),
  });

  const fallbackChainOk =
    fallbackResult.usedFallback &&
    fallbackResult.selectedProvider !== null &&
    fallbackResult.selectedProvider.isOfflineLocal &&
    fallbackResult.fallbackEvents.length > 0;

  const noClientKeysField = MODEL_BRIDGE_CATALOG.every(
    (p) => !('apiKey' in p) && !('secret' in p) && !('token' in p)
  );

  const emptySession = new Set<string>();
  const externalAllPrepared = MODEL_BRIDGE_CATALOG.filter(
    (p) => !p.isOfflineLocal && p.requiresServerKey
  ).every((p) => resolveHonestProviderStatus(p, emptySession) === 'preparado');

  const urlNoLogoTrue = buildPollinationsUrl('lighthouse scene', 1024, 576, 42, true);
  const urlNoLogoFalse = buildPollinationsUrl('lighthouse scene', 1024, 576, 42, false);
  const nologoToggleOk =
    urlNoLogoTrue.includes('nologo=true&referrer=manueldarlin430-lgtm.github.io') &&
    urlNoLogoFalse.includes('nologo=false&referrer=manueldarlin430-lgtm.github.io');

  return [
    {
      id: 'mb-guard-blocks-paid',
      name: 'FREE TIER GUARD bloquea modelos de pago y tarjeta',
      passed: !paidCheck.allowed && !openRouterPaidCheck.allowed,
      detail:
        !paidCheck.allowed && !openRouterPaidCheck.allowed
          ? 'Bloqueó tanto el modelo con facturación/tarjeta como OpenRouter sin sufijo «:free».'
          : 'Error: permitió un modelo no gratuito.',
    },
    {
      id: 'mb-guard-allows-free',
      name: 'FREE TIER GUARD permite modelos :free y locales',
      passed: openRouterFreeCheck.allowed,
      detail: openRouterFreeCheck.allowed
        ? 'Permitió correctamente «meta-llama/llama-3.1-8b-instruct:free» sin tarjeta.'
        : openRouterFreeCheck.reason,
    },
    {
      id: 'mb-fallback-router',
      name: 'FALLBACK ROUTER cambia al siguiente gratuito o local y lo registra',
      passed: fallbackChainOk,
      detail: fallbackChainOk
        ? `${fallbackResult.summary} (${fallbackResult.fallbackEvents.length} evento registrado).`
        : 'No se pudo completar la cadena de respaldo automático.',
    },
    {
      id: 'mb-no-client-keys',
      name: 'Claves solo en servidor (0 claves en el cliente)',
      passed: noClientKeysField,
      detail: noClientKeysField
        ? 'Ningún conector del catálogo contiene ni pide claves, tokens ni datos bancarios.'
        : 'Se detectó un campo sensible inesperado en el catálogo.',
    },
    {
      id: 'mb-honest-status',
      name: 'Estado honesto («No conectado» ≠ «conectado/probado»)',
      passed: externalAllPrepared,
      detail: externalAllPrepared
        ? 'Todos los conectores externos inician como «No conectado — pendiente de proveedor/clave del servidor»; solo una prueba gratuita real cambia a «Conectado / probado».'
        : 'Algún conector externo se marcó como conectado sin prueba real.',
    },
    {
      id: 'mb-hide-ai-logo-url',
      name: 'Interruptor «Ocultar logo de IA» cambia nologo=true / nologo=false en URL',
      passed: nologoToggleOk,
      detail: nologoToggleOk
        ? 'Activado envía nologo=true y desactivado envía nologo=false manteniendo referrer=manueldarlin430-lgtm.github.io.'
        : 'Error al cambiar el parámetro nologo según la preferencia.',
    },
  ];
}

export function formatShortDateTime(iso?: string): string {
  if (!iso) return 'Sin intentos aún';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Sin intentos aún';
  return d.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
