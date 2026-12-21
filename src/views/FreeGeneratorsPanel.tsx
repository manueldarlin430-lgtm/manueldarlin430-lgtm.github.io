import { useMemo, useRef, useState } from 'react';
import {
  FREE_GENERATORS,
  ECLIPSE_TAGS,
  eclipsePromptFor,
  generateWithGenerator,
  isActive,
  loadTests,
  saveTest,
  type FreeGenerator,
  type TestRecord,
} from '../lib/freeImageGenerators';

const box: React.CSSProperties = {
  background: '#0b0b14', color: '#f4f1ff', minHeight: '100vh',
  padding: '20px 16px 90px', fontFamily: 'system-ui, sans-serif',
};
const card: React.CSSProperties = {
  background: '#161624', border: '1px solid #2c2c44', borderRadius: 14, padding: 14,
};
const btn: React.CSSProperties = {
  background: '#7c3aed', color: '#fff', border: 0, borderRadius: 10,
  padding: '10px 16px', fontWeight: 700, cursor: 'pointer',
};
const btnGhost: React.CSSProperties = { ...btn, background: '#26263c' };
const input: React.CSSProperties = {
  width: '100%', background: '#10101c', color: '#f4f1ff', border: '1px solid #34344f',
  borderRadius: 10, padding: 10, boxSizing: 'border-box',
};

function statusLabel(gen: FreeGenerator, tests: Record<string, TestRecord>, testingId: string | null): string {
  if (!gen.enabled) return 'Desactivado (no funcionó en la prueba)';
  if (testingId === gen.id) return 'Probando…';
  const t = tests[gen.id];
  if (!t) return 'Sin probar';
  return t.ok ? 'Funcionó' : 'No funcionó en la última prueba';
}

export default function FreeGeneratorsPanel() {
  const [prompt, setPrompt] = useState(ECLIPSE_TAGS);
  const [seed, setSeed] = useState(42);
  const [selected, setSelected] = useState<string>(() => localStorage.getItem('nexoverse-free-gen-selected') || 'auto');
  const [tests, setTests] = useState<Record<string, TestRecord>>(() => loadTests());
  const [busy, setBusy] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [result, setResult] = useState<{ url: string; name: string; ms: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const stopRef = useRef(false);

  const providers = useMemo(() => [...new Set(FREE_GENERATORS.map((g) => g.provider))], []);
  const activeCount = FREE_GENERATORS.filter((g) => isActive(g, tests)).length;

  function addLog(msg: string) {
    setLog((prev) => [...prev.slice(-30), msg]);
  }

  async function runOne(gen: FreeGenerator, text: string, useSeed: number): Promise<boolean> {
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setTestingId(gen.id);
    addLog('▶ ' + gen.name + ' (' + gen.provider + ')…');
    try {
      const out = await generateWithGenerator(gen, text, useSeed, addLog, ctrl.signal);
      const rec: TestRecord = {
        ok: true, ms: out.ms, at: new Date().toISOString(),
        url: out.url.startsWith('blob:') ? undefined : out.url,
      };
      setTests(saveTest(gen.id, rec));
      setResult({ url: out.url, name: gen.name, ms: out.ms });
      addLog('✅ ' + gen.name + ' funcionó en ' + Math.round(out.ms / 1000) + ' s');
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setTests(saveTest(gen.id, { ok: false, ms: 0, at: new Date().toISOString(), error: message }));
      addLog('❌ ' + gen.name + ': ' + message);
      return false;
    } finally {
      setTestingId(null);
      abortRef.current = null;
    }
  }

  async function handleGenerate() {
    if (busy) return;
    setBusy(true);
    stopRef.current = false;
    try {
      if (selected !== 'auto') {
        const gen = FREE_GENERATORS.find((g) => g.id === selected);
        if (gen) await runOne(gen, prompt, seed);
        return;
      }
      const candidates = FREE_GENERATORS.filter((g) => isActive(g, tests));
      if (!candidates.length) {
        addLog('No queda ningún generador activo. Prueba uno manualmente para reactivarlo.');
        return;
      }
      for (const gen of candidates) {
        if (stopRef.current) break;
        const ok = await runOne(gen, gen.danbooru ? prompt : prompt, seed);
        if (ok) break;
        addLog('Pasando al siguiente generador activo…');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleTest(gen: FreeGenerator) {
    if (busy) return;
    setBusy(true);
    stopRef.current = false;
    try {
      await runOne(gen, eclipsePromptFor(gen), 42);
    } finally {
      setBusy(false);
    }
  }

  async function handleTestAll() {
    if (busy) return;
    setBusy(true);
    stopRef.current = false;
    addLog('Probando todos con la escena del eclipse, uno por uno (semilla 42)…');
    try {
      for (const gen of FREE_GENERATORS) {
        if (stopRef.current) { addLog('Prueba detenida por el usuario.'); break; }
        await runOne(gen, eclipsePromptFor(gen), 42);
      }
      addLog('Prueba completa. Solo quedan activos los que funcionaron.');
    } finally {
      setBusy(false);
    }
  }

  function handleStop() {
    stopRef.current = true;
    abortRef.current?.abort();
  }

  return (
    <div style={box}>
      <div style={{ maxWidth: 980, margin: '0 auto' }}>
        <a href="#" style={{ color: '#c4b5fd' }}>← Volver a NexoVerse</a>
        <h1 style={{ fontSize: 28, margin: '12px 0 4px' }}>🎨 Generadores de imagen gratuitos</h1>
        <p style={{ color: '#b9b4d0', marginTop: 0 }}>
          Sin tarjeta, sin pago y sin clave personal. Anime profesional con consistencia:
          la misma semilla y tu prompt de personaje se pasan a cada generador.
          Activos ahora: <strong>{activeCount} de {FREE_GENERATORS.length}</strong>.
          Son servicios gratuitos de terceros: puede haber cola, cuota o errores, y se muestran tal cual.
        </p>

        <div style={{ ...card, display: 'grid', gap: 10 }}>
          <label>
            Generador
            <select
              style={input}
              value={selected}
              onChange={(e) => { setSelected(e.target.value); localStorage.setItem('nexoverse-free-gen-selected', e.target.value); }}
            >
              <option value="auto">Automático (prueba en orden hasta que uno funcione)</option>
              {providers.map((p) => (
                <optgroup key={p} label={p}>
                  {FREE_GENERATORS.filter((g) => g.provider === p).map((g) => (
                    <option key={g.id} value={g.id} disabled={!g.enabled}>
                      {g.name}{g.enabled ? '' : ' (desactivado)'}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            Prompt (para anime: etiquetas danbooru + descripción de tu personaje para consistencia)
            <textarea style={{ ...input, minHeight: 84 }} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </label>
          <label style={{ maxWidth: 220 }}>
            Semilla (consistencia)
            <input style={input} type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value) || 0)} />
          </label>
          <label>Clave gratuita de AI Horde (opcional, solo se guarda en tu navegador; sin ella la cola anónima puede ser larga). Consíguela gratis en aihorde.net<input style={input} type="password" placeholder="Pega tu clave de AI Horde (opcional)" defaultValue={localStorage.getItem('nexoverse-horde-key') || ''} onChange={(e) => localStorage.setItem('nexoverse-horde-key', e.target.value.trim())} /></label><div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button style={btn} onClick={handleGenerate} disabled={busy}>Generar imagen</button>
            <button style={btnGhost} onClick={handleTestAll} disabled={busy}>Probar todos con eclipse</button>
            {busy && <button style={{ ...btn, background: '#b91c1c' }} onClick={handleStop}>Detener</button>}
          </div>
          {log.length > 0 && (
            <pre style={{ background: '#0a0a12', borderRadius: 10, padding: 12, whiteSpace: 'pre-wrap', fontSize: 13, maxHeight: 240, overflow: 'auto' }}>
              {log.join('\n')}
            </pre>
          )}
          {result && (
            <figure style={{ margin: 0 }}>
              <img src={result.url} alt={'Imagen generada con ' + result.name} style={{ width: '100%', borderRadius: 12 }} />
              <figcaption style={{ color: '#b9b4d0', marginTop: 6 }}>
                Generada con {result.name} en {Math.round(result.ms / 1000)} s ·{' '}
                <a href={result.url} download target="_blank" rel="noreferrer" style={{ color: '#c4b5fd' }}>Descargar / abrir</a>
              </figcaption>
            </figure>
          )}
        </div>

        <h2 style={{ marginTop: 28 }}>Cada generador y su prueba del eclipse</h2>
        <p style={{ color: '#b9b4d0' }}>
          Escena de prueba: dos personajes anime originales en una azotea mirando un eclipse solar total
          con corona brillante sobre una ciudad costera al atardecer, semilla 42.
          El que falle su última prueba sale del modo Automático hasta que una nueva prueba funcione.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 14 }}>
          {FREE_GENERATORS.map((gen) => {
            const t = tests[gen.id];
            const label = statusLabel(gen, tests, testingId);
            return (
              <article key={gen.id} style={{ ...card, opacity: gen.enabled ? 1 : 0.55 }}>
                <h3 style={{ margin: '0 0 2px', fontSize: 17 }}>{gen.name}</h3>
                <div style={{ color: '#a78bfa', fontSize: 13, fontWeight: 700 }}>{gen.provider} · Gratis sin clave · Semilla: {gen.seed ? 'sí' : 'no'}</div>
                <p style={{ color: '#b9b4d0', fontSize: 14 }}>{gen.notes}</p>
                <div style={{ fontWeight: 800, color: label.startsWith('Funcionó') ? '#4ade80' : label.startsWith('Probando') ? '#facc15' : '#f87171' }}>
                  {label}
                </div>
                {t?.ok && <div style={{ color: '#b9b4d0', fontSize: 13 }}>Última prueba: {Math.round(t.ms / 1000)} s · {new Date(t.at).toLocaleString()}</div>}
                {t && !t.ok && t.error && <div style={{ color: '#fca5a5', fontSize: 13 }}>{t.error}</div>}
                {t?.url && <img src={t.url} alt={'Prueba del eclipse con ' + gen.name} style={{ width: '100%', borderRadius: 10, marginTop: 10 }} />}
                <button style={{ ...btnGhost, marginTop: 12 }} onClick={() => handleTest(gen)} disabled={busy || !gen.enabled}>
                  Probar con eclipse
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
