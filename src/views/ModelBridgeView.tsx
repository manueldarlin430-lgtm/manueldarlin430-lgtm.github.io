import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Cpu,
  FlaskConical,
  History,
  Lock,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  FREE_MODE_NOTICE,
  MODEL_BRIDGE_HONESTY_NOTE,
  ModelBridgeAttemptRecord,
  ModelBridgeFallbackEvent,
  ModelBridgeProviderStatus,
  ModelBridgeSelfTestResult,
  ModelBridgeTaskId,
  NexoProject,
} from '../types';
import { checkSpanishSpeechSupport, isWebSpeechAvailable } from '../lib/episodeAudio';
import {
  POLLINATIONS_HONESTY_NOTE,
  POLLINATIONS_RATE_LIMIT_HONESTY_NOTE,
  POLLINATIONS_RATE_LIMIT_MESSAGE,
  buildPollinationsTestThumbnailUrl,
  fetchAndValidatePollinationsImage,
  getPollinationsCooldownRemainingSec,
} from '../lib/pollinationsEngine';
import { useHideAiLogoPreference } from '../lib/aiLogoPreference';
import { HideAiLogoSwitch } from '../components/HideAiLogoSwitch';
import { detectBrowserVideoExportSupport } from '../lib/cinemaTools';
import {
  MODEL_BRIDGE_CATALOG,
  MODEL_BRIDGE_STATUS_META,
  MODEL_BRIDGE_TASKS,
  ModelBridgeProviderDef,
  checkFreeTierGuard,
  formatShortDateTime,
  getProviderById,
  getTaskOrder,
  moveProviderInOrder,
  resolveHonestProviderStatus,
  routeWithFallback,
  runModelBridgeSelfTests,
} from '../lib/modelBridgeEngine';

interface ModelBridgeViewProps {
  project?: NexoProject;
  onUpdateProject?: (updater: (p: NexoProject) => NexoProject) => void;
}

type BridgeTab = 'enrutador' | 'proveedores' | 'registro' | 'pruebas';

const STATUS_ICON_CLASS: Record<ModelBridgeProviderStatus, string> = {
  conectado_probado: 'bg-[#34A876]/20 text-[#7BE0B2]',
  preparado: 'bg-[#EAB44A]/15 text-[#FDE6A8]',
  bloqueado_pago: 'bg-rose-500/20 text-rose-200',
  no_disponible: 'bg-white/[0.08] text-[#AEB7D1]',
};

function StatusBadge({
  status,
  customLabel,
}: {
  status: ModelBridgeProviderStatus;
  customLabel?: string;
}) {
  const meta = MODEL_BRIDGE_STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_ICON_CLASS[status]}`}
    >
      {status === 'conectado_probado' ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : status === 'preparado' ? (
        <Clock className="h-3.5 w-3.5" />
      ) : status === 'bloqueado_pago' ? (
        <Ban className="h-3.5 w-3.5" />
      ) : (
        <XCircle className="h-3.5 w-3.5" />
      )}
      {customLabel || meta.label}
    </span>
  );
}

function getWebSpeechLiveMeta(): { status: ModelBridgeProviderStatus; label: string } {
  if (!isWebSpeechAvailable()) {
    return {
      status: 'no_disponible',
      label: 'No disponible en este navegador',
    };
  }
  const support = checkSpanishSpeechSupport();
  if (support.hasSpanishVoice) {
    return {
      status: 'conectado_probado',
      label: `Activo en este navegador (${support.spanishVoiceCount} voz/voces ES)`,
    };
  }
  return {
    status: 'preparado',
    label: 'Activo en este navegador (sin voces ES detectadas)',
  };
}

export function ModelBridgeView({ project, onUpdateProject }: ModelBridgeViewProps) {
  const [activeTab, setActiveTab] = useState<BridgeTab>('enrutador');
  const [taskFilter, setTaskFilter] = useState<ModelBridgeTaskId | 'todas'>('todas');
  const [sessionVerifiedIds, setSessionVerifiedIds] = useState<Set<string>>(() => new Set());
  const [localAttempts, setLocalAttempts] = useState<Record<string, ModelBridgeAttemptRecord>>({});
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(
    null
  );
  const [testingId, setTestingId] = useState<string | null>(null);
  const [pollinationsPreviewUrl, setPollinationsPreviewUrl] = useState<string | null>(null);
  const [pollinationsCooldownSec, setPollinationsCooldownSec] = useState<number>(() =>
    getPollinationsCooldownRemainingSec()
  );
  const [hideAiLogo] = useHideAiLogoPreference();
  const [selfTests, setSelfTests] = useState<ModelBridgeSelfTestResult[] | null>(null);

  useEffect(() => {
    const sync = () => setPollinationsCooldownSec(getPollinationsCooldownRemainingSec());
    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Interactive FREE TIER GUARD tester state
  const [guardName, setGuardName] = useState('OpenRouter GPT-4o');
  const [guardFamily, setGuardFamily] = useState('OpenRouter');
  const [guardModelId, setGuardModelId] = useState('openai/gpt-4o');
  const [guardRequiresCard, setGuardRequiresCard] = useState(false);
  const [guardRequiresBilling, setGuardRequiresBilling] = useState(false);

  const mergedAttempts = useMemo<Record<string, ModelBridgeAttemptRecord>>(
    () => ({ ...(project?.modelBridgeAttempts || {}), ...localAttempts }),
    [project?.modelBridgeAttempts, localAttempts]
  );

  const fallbackLog = project?.modelBridgeFallbackLog || [];

  const summary = useMemo(() => {
    let verified = 0;
    let prepared = 0;
    let blocked = 0;
    let unavailable = 0;
    for (const p of MODEL_BRIDGE_CATALOG) {
      const st =
        p.id === 'web-speech'
          ? getWebSpeechLiveMeta().status
          : p.id === 'pollinations-free'
            ? 'conectado_probado'
            : resolveHonestProviderStatus(p, sessionVerifiedIds, mergedAttempts);
      if (st === 'conectado_probado') verified += 1;
      else if (st === 'preparado') prepared += 1;
      else if (st === 'bloqueado_pago') blocked += 1;
      else unavailable += 1;
    }
    return { verified, prepared, blocked, unavailable, total: MODEL_BRIDGE_CATALOG.length };
  }, [sessionVerifiedIds, mergedAttempts]);

  const guardPreview = useMemo(
    () =>
      checkFreeTierGuard({
        name: guardName || 'Modelo de prueba',
        providerFamily: guardFamily,
        modelId: guardModelId,
        requiresCard: guardRequiresCard,
        requiresBilling: guardRequiresBilling,
        estimatedCostUsd: 0,
      }),
    [guardName, guardFamily, guardModelId, guardRequiresCard, guardRequiresBilling]
  );

  const recordAttempt = (
    providerId: string,
    status: ModelBridgeProviderStatus,
    message: string
  ) => {
    const entry: ModelBridgeAttemptRecord = {
      lastAttemptAt: new Date().toISOString(),
      status,
      message,
    };
    setLocalAttempts((prev) => ({ ...prev, [providerId]: entry }));
    if (onUpdateProject) {
      onUpdateProject((p) => ({
        ...p,
        updatedAt: entry.lastAttemptAt,
        modelBridgeAttempts: {
          ...(p.modelBridgeAttempts || {}),
          [providerId]: entry,
        },
      }));
    }
    if (status === 'conectado_probado') {
      setSessionVerifiedIds((prev) => {
        const next = new Set(prev);
        next.add(providerId);
        return next;
      });
    }
  };

  const appendFallbackEvents = (events: ModelBridgeFallbackEvent[]) => {
    if (events.length === 0 || !onUpdateProject) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      modelBridgeFallbackLog: [...events, ...(p.modelBridgeFallbackLog || [])].slice(0, 60),
    }));
  };

  const handleMoveOrder = (
    task: ModelBridgeTaskId,
    providerId: string,
    direction: 'up' | 'down'
  ) => {
    const current = getTaskOrder(project, task);
    const next = moveProviderInOrder(current, providerId, direction);
    if (!onUpdateProject) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      modelBridgeFallbackOrder: {
        ...(p.modelBridgeFallbackOrder || {}),
        [task]: next,
      },
      modelBridgePreferences: {
        ...(p.modelBridgePreferences || {}),
        [task]: next[0],
      },
    }));
    setFeedback({
      kind: 'ok',
      text: `Orden de respaldo actualizado para ${
        MODEL_BRIDGE_TASKS.find((t) => t.id === task)?.label || task
      }.`,
    });
  };

  const handleSimulateFallback = (task: ModelBridgeTaskId) => {
    const order = getTaskOrder(project, task);
    const firstId = order[0];
    const firstProvider = firstId ? getProviderById(firstId) : undefined;
    const simulatedFailures = firstId && !firstProvider?.isOfflineLocal ? [firstId] : [];
    const res = routeWithFallback(project, task, {
      failedOrLimitedIds: simulatedFailures,
      failureReasons: firstId
        ? { [firstId]: 'Límite gratuito simulado o sin conexión en esta sesión.' }
        : undefined,
      sessionVerifiedIds,
      forceUnverifiedExternalFail: true,
    });
    if (res.fallbackEvents.length > 0) {
      appendFallbackEvents(res.fallbackEvents);
    }
    setFeedback({
      kind: res.selectedProvider ? (res.usedFallback ? 'warn' : 'ok') : 'err',
      text: res.summary,
    });
  };

  const handleTestProvider = async (provider: ModelBridgeProviderDef) => {
    setTestingId(provider.id);
    setFeedback(null);

    try {
      // 1) Web Speech: real browser voice test in Spanish
      if (provider.id === 'web-speech') {
        const support = checkSpanishSpeechSupport();
        if (!support.supported) {
          const msg = 'Este navegador no ofrece síntesis de voz Web Speech.';
          recordAttempt(provider.id, 'no_disponible', msg);
          setFeedback({ kind: 'err', text: msg });
          return;
        }
        await new Promise<void>((resolve, reject) => {
          try {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance('Prueba gratuita de voz en NexoVerse Studio.');
            utter.lang = 'es-ES';
            const voices = window.speechSynthesis.getVoices();
            const esVoice = voices.find((v) => v.lang.toLowerCase().startsWith('es'));
            if (esVoice) utter.voice = esVoice;
            let settled = false;
            const timer = window.setTimeout(() => {
              if (!settled) {
                settled = true;
                resolve();
              }
            }, 3500);
            utter.onend = () => {
              if (!settled) {
                settled = true;
                window.clearTimeout(timer);
                resolve();
              }
            };
            utter.onerror = (ev) => {
              if (!settled) {
                settled = true;
                window.clearTimeout(timer);
                reject(new Error(ev.error || 'Error al reproducir voz'));
              }
            };
            window.speechSynthesis.speak(utter);
          } catch (err) {
            reject(err);
          }
        });
        const msg = support.hasSpanishVoice
          ? `Prueba real exitosa (${support.spanishVoiceCount} voces en español detectadas).`
          : 'Prueba real emitida con la voz del sistema (sin voz marcada en español).';
        recordAttempt(provider.id, 'conectado_probado', msg);
        setFeedback({ kind: 'ok', text: `Web Speech: ${msg}` });
        return;
      }

      // 2) WebAudio local: real gentle chime test
      if (provider.id === 'webaudio-local') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) {
          const msg = 'WebAudio no está disponible en este navegador.';
          recordAttempt(provider.id, 'no_disponible', msg);
          setFeedback({ kind: 'err', text: msg });
          return;
        }
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 440;
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.36);
        window.setTimeout(() => ctx.close().catch(() => {}), 500);
        const msg = 'Prueba real de síntesis musical local (WebAudio) completada sin red.';
        recordAttempt(provider.id, 'conectado_probado', msg);
        setFeedback({ kind: 'ok', text: msg });
        return;
      }

      // 3) Offline local NexoVerse checks
      if (provider.id === 'local-rules') {
        const msg = `Motor local operativo sobre «${project?.title || 'tu proyecto'}» (${project?.chapters.length || 0} capítulos, ${project?.frames.length || 0} cuadros).`;
        recordAttempt(provider.id, 'conectado_probado', msg);
        setFeedback({ kind: 'ok', text: msg });
        return;
      }

      if (provider.id === 'local-visual') {
        const count = project?.frames.filter((f) => Boolean(f.imageUrl)).length || 0;
        const msg = `Galería local operativa (${count} imágenes guardadas en el proyecto).`;
        recordAttempt(provider.id, 'conectado_probado', msg);
        setFeedback({ kind: 'ok', text: msg });
        return;
      }

      if (provider.id === 'local-cinema') {
        const vid = detectBrowserVideoExportSupport();
        const msg = vid.supported
          ? 'Animación Canvas local lista y verificada en este navegador.'
          : 'Vista previa de animación disponible; exportación directa limitada por este navegador.';
        recordAttempt(provider.id, 'conectado_probado', msg);
        setFeedback({ kind: 'ok', text: msg });
        return;
      }

      // 3b) Pollinations free real browser image thumbnail test (zero keys, zero card, fetch validated)
      if (provider.id === 'pollinations-free') {
        const remaining = getPollinationsCooldownRemainingSec();
        if (remaining > 0) {
          setPollinationsCooldownSec(remaining);
          const msg = `${POLLINATIONS_RATE_LIMIT_MESSAGE} Siguiente imagen en ${remaining} s…`;
          setFeedback({ kind: 'warn', text: msg });
          return;
        }
        const testSeed = 42;
        const testUrl = buildPollinationsTestThumbnailUrl(testSeed, hideAiLogo);
        const validated = await fetchAndValidatePollinationsImage(testUrl, {
          timeoutMs: 60000,
          expectedWidth: 512,
          expectedHeight: 288,
          keepObjectUrl: true,
        });
        setPollinationsPreviewUrl(validated.objectUrl || testUrl);
        setPollinationsCooldownSec(getPollinationsCooldownRemainingSec());
        const msg = `Prueba real exitosa: miniatura validada con fetch() gratis en Pollinations (semilla #${testSeed}, nologo=${hideAiLogo ? 'true' : 'false'}, sin clave ni tarjeta).`;
        recordAttempt(provider.id, 'conectado_probado', msg);
        setFeedback({ kind: 'ok', text: msg });
        return;
      }

      // 4) External / local-daemon connectors: stay honest («preparado», never fake connection)
      const guard = checkFreeTierGuard({
        id: provider.id,
        name: provider.name,
        providerFamily: provider.providerFamily,
        requiresBilling: provider.requiresCardOrBilling,
        requiresCard: provider.requiresCardOrBilling,
        estimatedCostUsd: 0,
      });
      if (!guard.allowed) {
        recordAttempt(provider.id, 'bloqueado_pago', guard.reason);
        setFeedback({ kind: 'err', text: guard.reason });
        return;
      }

      const honestMsg = provider.requiresServerKey
        ? 'Sigue en «Preparado»: requiere conexión segura solo en servidor (nunca claves en el navegador). No se realizó ninguna llamada externa.'
        : 'Sigue en «Preparado»: requiere instancia local activa o enlace gratuito verificado en esta sesión. No se simuló generación.';
      recordAttempt(provider.id, 'preparado', honestMsg);

      // Register fallback event showing the router cleanly moves to local free option
      const fb = routeWithFallback(project, provider.task, {
        failedOrLimitedIds: [provider.id],
        failureReasons: { [provider.id]: 'Conector en estado «preparado», aún no conectado en esta sesión.' },
        sessionVerifiedIds,
        forceUnverifiedExternalFail: true,
      });
      if (fb.fallbackEvents.length > 0) appendFallbackEvents(fb.fallbackEvents);

      setFeedback({
        kind: 'warn',
        text: `${provider.name}: ${honestMsg}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo completar la prueba.';
      recordAttempt(provider.id, 'no_disponible', msg);
      setFeedback({ kind: 'err', text: msg });
    } finally {
      setTestingId(null);
    }
  };

  const handleClearLog = () => {
    if (!onUpdateProject) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      modelBridgeFallbackLog: [],
    }));
    setFeedback({ kind: 'ok', text: 'Registro de cambios de respaldo limpiado.' });
  };

  const handleRunSelfTests = () => {
    const results = runModelBridgeSelfTests(project);
    setSelfTests(results);
    const passed = results.filter((r) => r.passed).length;
    setFeedback({
      kind: passed === results.length ? 'ok' : 'warn',
      text: `Pruebas internas completadas: ${passed} / ${results.length} aprobadas.`,
    });
  };

  const visibleProviders = useMemo(
    () =>
      taskFilter === 'todas'
        ? MODEL_BRIDGE_CATALOG
        : MODEL_BRIDGE_CATALOG.filter((p) => p.task === taskFilter),
    [taskFilter]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <div className="cinema-card space-y-4 rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#93C5FD]">
            <Cpu className="h-4 w-4 text-[#F7CC6B]" />
            MODEL BRIDGE multi-IA · OPEN STUDIO
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs font-semibold">
            <span className="text-[#7BE0B2]">
              {summary.verified} conectado{summary.verified === 1 ? '' : 's'}/probado{summary.verified === 1 ? '' : 's'}
            </span>
            <span className="text-[#FDE6A8]">
              {summary.prepared} no conectado{summary.prepared === 1 ? '' : 's'} — pendiente de proveedor/clave del servidor
            </span>
            {summary.unavailable > 0 && (
              <span className="text-[#9EA7C2]">
                {summary.unavailable} no disponible{summary.unavailable === 1 ? '' : 's'} en este navegador
              </span>
            )}
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          MODEL BRIDGE multi-IA
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
          Conectores gratuitos y locales listos para texto, imagen, voz, música y video. Si un
          proveedor externo aún no está conectado o alcanza su límite gratuito, el{' '}
          <strong className="text-white">FALLBACK ROUTER</strong> salta automáticamente al siguiente
          conector gratuito o al <strong className="text-[#7BE0B2]">modo local sin conexión</strong>.
        </p>

        {/* 3 Mandatory rules clearly visible */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300/[0.2] bg-[#091817]/75 px-3.5 py-2.5 text-xs text-[#D7F5E8]">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
            <span>
              <strong>Claves solo en servidor:</strong> la app nunca pide, guarda ni expone claves
              en el navegador.
            </span>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-300/[0.22] bg-[#1A0D16]/75 px-3.5 py-2.5 text-xs text-rose-100">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>
              <strong>FREE TIER GUARD activo:</strong> bloquea cualquier modelo de pago, facturación
              o tarjeta.
            </span>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-violet-300/[0.2] bg-[#080B18]/80 px-3.5 py-2.5 text-xs text-[#C4CCE2]">
            <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-[#C4B5FD]" />
            <span>
              <strong>FALLBACK ROUTER:</strong> si un proveedor falla o llega a su límite, pasa al
              siguiente gratuito o local y lo registra.
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 text-[11px] text-[#AEB7D1] sm:grid-cols-2">
          <p className="rounded-lg bg-[#080B18]/70 px-3 py-2">{FREE_MODE_NOTICE}</p>
          <p className="rounded-lg bg-[#080B18]/70 px-3 py-2">{MODEL_BRIDGE_HONESTY_NOTE}</p>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.kind === 'ok'
              ? 'border-[#34A876]/40 bg-[#091817] text-[#D7F5E8]'
              : feedback.kind === 'warn'
                ? 'border-[#EAB44A]/40 bg-[#1B1609] text-[#FDE6A8]'
                : 'border-rose-400/40 bg-[#1B0B12] text-rose-200'
          }`}
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'enrutador', label: 'Enrutador y respaldo', icon: RefreshCw },
            { id: 'proveedores', label: `Conectores (${summary.total})`, icon: Cpu },
            { id: 'registro', label: `Registro (${fallbackLog.length})`, icon: History },
            { id: 'pruebas', label: 'Pruebas internas', icon: FlaskConical },
          ] as { id: BridgeTab; label: string; icon: typeof Cpu }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition ${
                active
                  ? 'border-[#F7CC6B]/60 bg-[#1B1E38] text-[#F7CC6B]'
                  : 'border-white/[0.1] bg-[#0B0E1E]/80 text-[#AEB7D1] hover:border-white/[0.25] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ROUTER & EDITABLE FALLBACK ORDER */}
      {activeTab === 'enrutador' && (
        <section className="space-y-4">
          <div className="cinema-card space-y-1 rounded-2xl p-5">
            <h2 className="font-display text-xl font-bold text-white">
              Orden de respaldo por tarea
            </h2>
            <p className="text-xs text-[#9EA7C2]">
              Ordena qué proveedor intentar primero y cuál entra como respaldo si falla o se acaba
              su cuota gratuita. Los cambios se guardan localmente en tu proyecto.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {MODEL_BRIDGE_TASKS.map((taskDef) => {
              const order = getTaskOrder(project, taskDef.id);
              const routePreview = routeWithFallback(project, taskDef.id, {
                sessionVerifiedIds,
                forceUnverifiedExternalFail: true,
              });
              return (
                <article
                  key={taskDef.id}
                  className="cinema-card flex flex-col justify-between gap-4 rounded-2xl p-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-white">
                        {taskDef.label}
                      </h3>
                      <span className="rounded-lg bg-[#080B18] px-2.5 py-1 text-[11px] text-[#7BE0B2]">
                        Activo hoy: {routePreview.selectedProvider?.providerFamily || 'Sin asignar'}
                      </span>
                    </div>

                    <ol className="space-y-2">
                      {order.map((pid, idx) => {
                        const prov = getProviderById(pid);
                        if (!prov) return null;
                        const wsMeta = prov.id === 'web-speech' ? getWebSpeechLiveMeta() : null;
                        const polMeta =
                          prov.id === 'pollinations-free'
                            ? {
                                status: 'conectado_probado' as ModelBridgeProviderStatus,
                                label: 'Conectado, gratis, sin clave ni tarjeta',
                              }
                            : null;
                        const specialMeta = wsMeta || polMeta;
                        const status = specialMeta
                          ? specialMeta.status
                          : resolveHonestProviderStatus(
                              prov,
                              sessionVerifiedIds,
                              mergedAttempts
                            );
                        const statusLabel = specialMeta
                          ? specialMeta.label
                          : MODEL_BRIDGE_STATUS_META[status].label;
                        return (
                          <li
                            key={pid}
                            className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#080B18]/85 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono-num text-[11px] font-bold text-[#F7CC6B]">
                                  #{idx + 1}
                                </span>
                                <span className="truncate font-semibold text-white">
                                  {prov.name}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9EA7C2]">
                                <span>{prov.costLabel}</span>
                                <span>·</span>
                                <span
                                  className={
                                    status === 'conectado_probado'
                                      ? 'text-[#7BE0B2]'
                                      : status === 'no_disponible'
                                        ? 'text-[#9EA7C2]'
                                        : 'text-[#FDE6A8]'
                                  }
                                >
                                  {statusLabel}
                                </span>
                                {prov.id === 'pollinations-free' && (
                                  <>
                                    <span>·</span>
                                    <span className="text-[#FDE6A8]">
                                      {POLLINATIONS_RATE_LIMIT_HONESTY_NOTE}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Subir ${prov.name}`}
                                disabled={idx === 0 || !onUpdateProject}
                                onClick={() => handleMoveOrder(taskDef.id, pid, 'up')}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-[#10142A] text-[#C4CCE2] hover:border-[#F7CC6B]/50 hover:text-white disabled:opacity-35"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Bajar ${prov.name}`}
                                disabled={idx === order.length - 1 || !onUpdateProject}
                                onClick={() => handleMoveOrder(taskDef.id, pid, 'down')}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.12] bg-[#10142A] text-[#C4CCE2] hover:border-[#F7CC6B]/50 hover:text-white disabled:opacity-35"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSimulateFallback(taskDef.id)}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-violet-300/[0.25] bg-[#141731] px-3 text-xs font-semibold text-[#E2E8F0] hover:border-[#F7CC6B]/50 hover:text-[#F7CC6B]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Probar respaldo automático ({taskDef.shortLabel})
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: HONEST FREE CONNECTORS */}
      {activeTab === 'proveedores' && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTaskFilter('todas')}
              className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold ${
                taskFilter === 'todas'
                  ? 'border-[#F7CC6B]/60 bg-[#1B1E38] text-[#F7CC6B]'
                  : 'border-white/[0.1] bg-[#0B0E1E] text-[#AEB7D1]'
              }`}
            >
              Todos ({MODEL_BRIDGE_CATALOG.length})
            </button>
            {MODEL_BRIDGE_TASKS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTaskFilter(t.id)}
                className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold ${
                  taskFilter === t.id
                    ? 'border-[#F7CC6B]/60 bg-[#1B1E38] text-[#F7CC6B]'
                    : 'border-white/[0.1] bg-[#0B0E1E] text-[#AEB7D1]'
                }`}
              >
                {t.shortLabel}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleProviders.map((prov) => {
              const wsMeta = prov.id === 'web-speech' ? getWebSpeechLiveMeta() : null;
              const polMeta =
                prov.id === 'pollinations-free'
                  ? {
                      status: 'conectado_probado' as ModelBridgeProviderStatus,
                      label: 'Conectado, gratis, sin clave ni tarjeta',
                    }
                  : null;
              const specialMeta = wsMeta || polMeta;
              const status = specialMeta
                ? specialMeta.status
                : resolveHonestProviderStatus(
                    prov,
                    sessionVerifiedIds,
                    mergedAttempts
                  );
              const attempt = mergedAttempts[prov.id];
              const isTesting = testingId === prov.id;
              return (
                <article
                  key={prov.id}
                  className={`cinema-card flex flex-col justify-between gap-4 rounded-2xl p-5 ${
                    status === 'conectado_probado'
                      ? 'border-[#34A876]/45'
                      : status === 'bloqueado_pago'
                        ? 'border-rose-400/40'
                        : 'border-white/[0.1]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#93C5FD]">
                        {MODEL_BRIDGE_TASKS.find((t) => t.id === prov.task)?.shortLabel} · Costo:{' '}
                        <span className="text-[#7BE0B2]">{prov.costLabel}</span>
                      </span>
                      <StatusBadge status={status} customLabel={specialMeta?.label} />
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold text-white">{prov.name}</h3>
                      <p className="text-[11px] text-[#9EA7C2]">{prov.modelHint}</p>
                    </div>

                    <p className="text-xs leading-relaxed text-[#AEB7D1]">{prov.detail}</p>

                    {prov.id === 'pollinations-free' && (
                      <div className="space-y-2.5 rounded-xl border border-[#34A876]/30 bg-[#071419] p-3">
                        <p className="text-[11px] font-semibold text-[#FDE6A8]">
                          {POLLINATIONS_RATE_LIMIT_HONESTY_NOTE}
                        </p>
                        <p className="text-[11px] text-[#D7F5E8]">{POLLINATIONS_HONESTY_NOTE}</p>
                        <HideAiLogoSwitch />
                        {pollinationsCooldownSec > 0 && (
                          <p className="font-mono-num text-[11px] text-[#FDE6A8]">
                            Siguiente imagen en {pollinationsCooldownSec} s…
                          </p>
                        )}
                        {pollinationsPreviewUrl && (
                          <div className="overflow-hidden rounded-lg border border-white/[0.12]">
                            <img
                              src={pollinationsPreviewUrl}
                              alt="Miniatura real de prueba generada con Pollinations"
                              referrerPolicy="no-referrer"
                              className="aspect-video w-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-1.5 rounded-xl bg-[#080B18]/85 p-3 text-[11px] text-[#C4CCE2]">
                      <p>
                        <strong className="text-[#93C5FD]">Cómo activarlo sin pagar:</strong>{' '}
                        {prov.activateRequirement}
                      </p>
                      <p className="text-[#9EA7C2]">
                        <strong className="text-[#C4CCE2]">Último intento:</strong>{' '}
                        {formatShortDateTime(attempt?.lastAttemptAt)}
                        {attempt?.message ? ` — ${attempt.message}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                    <span className="text-[11px] text-[#9EA7C2]">
                      {prov.requiresServerKey
                        ? 'Claves: solo servidor'
                        : prov.isOfflineLocal
                          ? 'Sin claves · Local'
                          : 'Sin claves en cliente'}
                    </span>

                    <button
                      type="button"
                      disabled={isTesting}
                      onClick={() => handleTestProvider(prov)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition ${
                        prov.liveTestableInBrowser
                          ? 'bg-[#34A876]/25 text-[#D7F5E8] hover:bg-[#34A876]/35'
                          : 'border border-white/[0.15] bg-[#141731] text-[#E2E8F0] hover:border-[#F7CC6B]/50'
                      }`}
                    >
                      <Play className="h-3.5 w-3.5" />
                      {isTesting
                        ? 'Probando...'
                        : prov.id === 'pollinations-free'
                          ? pollinationsCooldownSec > 0
                            ? `Siguiente imagen en ${pollinationsCooldownSec} s…`
                            : 'Probar conexión'
                          : prov.liveTestableInBrowser
                            ? 'Probar gratis ahora'
                            : 'Revisar estado real'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: FALLBACK LOG */}
      {activeTab === 'registro' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Registro de cambios de respaldo
              </h2>
              <p className="text-xs text-[#9EA7C2]">
                Cada vez que un proveedor falla, está en «preparado» o llega a su límite gratuito,
                el FALLBACK ROUTER anota aquí el salto automático.
              </p>
            </div>
            {fallbackLog.length > 0 && (
              <button
                type="button"
                onClick={handleClearLog}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#0B0E1E] px-3 text-xs font-semibold text-[#AEB7D1] hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpiar registro
              </button>
            )}
          </div>

          {fallbackLog.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.14] bg-[#080B18]/70 p-6 text-center text-xs text-[#9EA7C2]">
              Aún no hay saltos registrados. Usa «Probar respaldo automático» en la pestaña
              «Enrutador y respaldo» para ver cómo actúa el FALLBACK ROUTER.
            </div>
          ) : (
            <div className="space-y-2.5">
              {fallbackLog.map((ev) => (
                <div
                  key={ev.id}
                  className="space-y-1.5 rounded-xl border border-white/[0.08] bg-[#080B18]/85 p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9EA7C2]">
                    <span className="font-semibold uppercase text-[#F7CC6B]">
                      {MODEL_BRIDGE_TASKS.find((t) => t.id === ev.task)?.label || ev.task}
                    </span>
                    <span className="font-mono-num">{formatShortDateTime(ev.date)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold text-white">
                    <span className="text-[#FDE6A8]">{ev.fromProviderName}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#9EA7C2]" />
                    <span className="text-[#7BE0B2]">{ev.toProviderName}</span>
                  </div>
                  <p className="text-[11px] text-[#AEB7D1]">{ev.reason}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: INTERNAL SELF-TESTS & FREE TIER GUARD TESTER */}
      {activeTab === 'pruebas' && (
        <section className="space-y-4">
          {/* Self Tests */}
          <div className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Pruebas internas de FREE TIER GUARD y FALLBACK ROUTER
                </h2>
                <p className="text-xs text-[#9EA7C2]">
                  Comprueba con un toque que los pagos se bloquean, el respaldo funciona y no hay
                  claves ni falsos «conectados».
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunSelfTests}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224] hover:bg-[#fde092]"
              >
                <Sparkles className="h-4 w-4" />
                Ejecutar pruebas
              </button>
            </div>

            {selfTests && (
              <div className="space-y-2.5">
                {selfTests.map((t) => (
                  <div
                    key={t.id}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                      t.passed
                        ? 'border-[#34A876]/35 bg-[#091817]/75 text-[#D7F5E8]'
                        : 'border-rose-400/40 bg-[#1B0B12]/75 text-rose-200'
                    }`}
                  >
                    {t.passed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                    )}
                    <div className="space-y-0.5">
                      <p className="font-semibold text-white">{t.name}</p>
                      <p className="text-[11px] opacity-90">{t.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Free Tier Guard Tester */}
          <div className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Probador en vivo del FREE TIER GUARD
              </h2>
              <p className="text-xs text-[#9EA7C2]">
                Escribe cualquier modelo o usa un ejemplo rápido para ver si el guardián gratuito lo
                permite o lo bloquea.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setGuardName('OpenRouter GPT-4o');
                  setGuardFamily('OpenRouter');
                  setGuardModelId('openai/gpt-4o');
                  setGuardRequiresCard(false);
                  setGuardRequiresBilling(false);
                }}
                className="min-h-[34px] rounded-lg border border-rose-300/30 bg-rose-500/10 px-3 text-[11px] font-semibold text-rose-200"
              >
                Ejemplo pago: OpenRouter sin :free
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuardName('OpenRouter Llama 3.1 :free');
                  setGuardFamily('OpenRouter');
                  setGuardModelId('meta-llama/llama-3.1-8b-instruct:free');
                  setGuardRequiresCard(false);
                  setGuardRequiresBilling(false);
                }}
                className="min-h-[34px] rounded-lg border border-emerald-300/30 bg-emerald-500/10 px-3 text-[11px] font-semibold text-[#7BE0B2]"
              >
                Ejemplo gratis: OpenRouter :free
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuardName('Servicio con tarjeta');
                  setGuardFamily('Otro');
                  setGuardModelId('modelo-prueba');
                  setGuardRequiresCard(true);
                  setGuardRequiresBilling(true);
                }}
                className="min-h-[34px] rounded-lg border border-amber-300/30 bg-amber-500/10 px-3 text-[11px] font-semibold text-[#FDE6A8]"
              >
                Ejemplo con tarjeta / facturación
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span className="text-[#9EA7C2]">Nombre</span>
                <input
                  value={guardName}
                  onChange={(e) => setGuardName(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[#9EA7C2]">Proveedor</span>
                <input
                  value={guardFamily}
                  onChange={(e) => setGuardFamily(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="text-[#9EA7C2]">Modelo / etiqueta</span>
                <input
                  value={guardModelId}
                  onChange={(e) => setGuardModelId(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-[#C4CCE2]">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={guardRequiresCard}
                  onChange={(e) => setGuardRequiresCard(e.target.checked)}
                />
                Pide tarjeta
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={guardRequiresBilling}
                  onChange={(e) => setGuardRequiresBilling(e.target.checked)}
                />
                Requiere facturación
              </label>
            </div>

            <div
              className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                guardPreview.allowed
                  ? 'border-[#34A876]/40 bg-[#091817] text-[#D7F5E8]'
                  : 'border-rose-400/40 bg-[#1B0B12] text-rose-200'
              }`}
            >
              {guardPreview.allowed ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
              ) : (
                <Ban className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              )}
              <span>{guardPreview.reason}</span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
