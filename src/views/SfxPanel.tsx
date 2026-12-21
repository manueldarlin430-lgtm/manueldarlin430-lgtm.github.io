import { useMemo, useRef, useState } from 'react';
import { SFX_LIBRARY, detectCues, playSfx, renderCuesToWav, type SfxCue } from '../lib/sfxEngine';

const box: React.CSSProperties = { background: '#0b0b14', color: '#f4f1ff', minHeight: '100vh', padding: '20px 16px 90px', fontFamily: 'system-ui, sans-serif' };
const card: React.CSSProperties = { background: '#161624', border: '1px solid #2c2c44', borderRadius: 14, padding: 14 };
const btn: React.CSSProperties = { background: '#7c3aed', color: '#fff', border: 0, borderRadius: 10, padding: '10px 16px', fontWeight: 700, cursor: 'pointer' };
const btnGhost: React.CSSProperties = { ...btn, background: '#26263c' };
const input: React.CSSProperties = { width: '100%', background: '#10101c', color: '#f4f1ff', border: '1px solid #34344f', borderRadius: 10, padding: 10, boxSizing: 'border-box' };

const EXAMPLE = `[00:00] Viento y lluvia sobre la ciudad, suena un trueno
[00:03] Ella camina, sus pasos resuenan
[00:06] Empieza a correr, respiracion agitada, latido fuerte
[00:09] Salta y aterriza, whoosh en el aire
[00:12] Desenvaina la espada, corte, las espadas chocan
[00:15] Golpe, patada, el cuerpo cae
[00:18] Magia, su poder despierta, portal de energia
[00:22] Explosion y boom cinematografico, campana final`;

export default function SfxPanel() {
  const [script, setScript] = useState(EXAMPLE);
  const [cues, setCues] = useState<SfxCue[]>(() => detectCues(EXAMPLE));
  const [volume, setVolume] = useState(1);
  const [playingUid, setPlayingUid] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const timersRef = useRef<number[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const categories = useMemo(() => [...new Set(SFX_LIBRARY.map((s) => s.category))], []);

  function audio(): { ctx: AudioContext; master: GainNode } {
    if (!ctxRef.current) {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
      ctxRef.current = ctx;
      masterRef.current = master;
    }
    void ctxRef.current.resume();
    return { ctx: ctxRef.current, master: masterRef.current as GainNode };
  }

  function stopAll() {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setPlayingUid(null);
    if (masterRef.current && ctxRef.current) {
      masterRef.current.gain.cancelScheduledValues(ctxRef.current.currentTime);
      masterRef.current.gain.setValueAtTime(0.0001, ctxRef.current.currentTime);
      masterRef.current.gain.setValueAtTime(0.9, ctxRef.current.currentTime + 0.15);
    }
    videoRef.current?.pause();
  }

  function playOne(id: string) {
    const { ctx, master } = audio();
    playSfx(ctx, master, id, ctx.currentTime + 0.03, volume);
    const def = SFX_LIBRARY.find((s) => s.id === id);
    setMessage('Sonando: ' + (def?.name ?? id));
  }

  function schedule(fromVideoTime: number) {
    stopAll();
    const { ctx, master } = audio();
    const start = ctx.currentTime + 0.15;
    let scheduled = 0;
    for (const cue of cues) {
      const offset = cue.time - fromVideoTime;
      if (offset < -0.05) continue;
      playSfx(ctx, master, cue.sfxId, start + Math.max(0, offset), volume);
      scheduled++;
      const timer = window.setTimeout(() => setPlayingUid(cue.uid), Math.max(0, offset) * 1000 + 150);
      timersRef.current.push(timer);
    }
    const endTimer = window.setTimeout(() => setPlayingUid(null), (Math.max(...cues.map((c) => c.time), 0) - fromVideoTime + 3) * 1000);
    timersRef.current.push(endTimer);
    setMessage(scheduled + ' efectos programados en sincronía con la acción.');
  }

  async function playWithVideo() {
    const video = videoRef.current;
    if (!video) { schedule(0); return; }
    schedule(video.currentTime);
    await video.play();
  }

  function addCueAtVideo(sfxId: string) {
    const t = videoRef.current ? Math.round(videoRef.current.currentTime * 10) / 10 : 0;
    const def = SFX_LIBRARY.find((s) => s.id === sfxId);
    setCues((prev) => [...prev, { uid: Math.random().toString(36).slice(2, 9), sfxId, time: t, label: 'Marcado en el video: ' + (def?.name ?? sfxId) }].sort((a, b) => a.time - b.time));
    playOne(sfxId);
  }

  async function downloadWav() {
    setMessage('Mezclando los efectos en un WAV…');
    const blob = await renderCuesToWav(cues, volume);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexoverse-efectos-sincronizados.wav';
    a.click();
    setMessage('WAV descargado: ponlo en tu editor de video desde el segundo 0 y queda sincronizado.');
  }

  return (
    <div style={box}>
      <div style={{ maxWidth: 980, margin: '0 auto' }}>
        <a href="#" style={{ color: '#c4b5fd' }}>← Volver a NexoVerse</a>
        <h1 style={{ fontSize: 28, margin: '12px 0 4px' }}>🔊 Efectos de sonido sincronizados</h1>
        <p style={{ color: '#b9b4d0', marginTop: 0 }}>
          {SFX_LIBRARY.length} efectos cinematográficos gratis, sintetizados en tu navegador (sin archivos ni pago):
          correr, golpes, pasos, espadas, explosiones, magia, clima y más. Pega tu guion con tiempos,
          detecta la acción, reprodúcelo con tu video o descarga el WAV mezclado para tu editor.
        </p>

        <div style={{ ...card, display: 'grid', gap: 10 }}>
          <label>
            Guion / acciones (una por línea, con tiempo [mm:ss] si quieres)
            <textarea style={{ ...input, minHeight: 170 }} value={script} onChange={(e) => setScript(e.target.value)} />
          </label>
          <label style={{ maxWidth: 280 }}>
            Volumen
            <input style={input} type="range" min={0.2} max={1.6} step={0.1} value={volume} onChange={(e) => setVolume(Number(e.target.value))} />
          </label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button style={btn} onClick={() => { const found = detectCues(script); setCues(found); setMessage(found.length + ' efectos detectados en el guion.'); }}>Detectar efectos del guion</button>
            <button style={btn} onClick={() => schedule(0)}>▶ Reproducir sincronizado</button>
            <button style={{ ...btn, background: '#b91c1c' }} onClick={stopAll}>Detener</button>
            <button style={btnGhost} onClick={downloadWav}>Descargar WAV mezclado</button>
          </div>
          {message && <div style={{ color: '#c4b5fd' }}>{message}</div>}
        </div>

        <div style={{ ...card, marginTop: 16, display: 'grid', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 20 }}>🎞️ Sincronizar con tu video</h2>
          <input style={input} type="file" accept="video/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setVideoUrl(URL.createObjectURL(f)); }} />
          {videoUrl && <video ref={videoRef} src={videoUrl} controls style={{ width: '100%', borderRadius: 12 }} />}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button style={btn} onClick={playWithVideo}>▶ Video + efectos en sincronía</button>
            <button style={btnGhost} onClick={() => { if (videoRef.current) videoRef.current.currentTime = 0; }}>Volver al inicio</button>
          </div>
          <div style={{ color: '#b9b4d0', fontSize: 14 }}>Mientras el video suena, toca un efecto para marcarlo justo en ese segundo:</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['pasos', 'correr', 'golpe', 'patada', 'whoosh', 'salto', 'aterrizaje', 'espada', 'explosion', 'magia', 'trueno', 'latido'].map((id) => {
              const def = SFX_LIBRARY.find((s) => s.id === id);
              return <button key={id} style={btnGhost} onClick={() => addCueAtVideo(id)}>{def?.emoji} {def?.name}</button>;
            })}
          </div>
        </div>

        <h2 style={{ marginTop: 28 }}>Línea de tiempo ({cues.length} efectos)</h2>
        <div style={{ display: 'grid', gap: 8 }}>
          {cues.map((cue) => {
            const def = SFX_LIBRARY.find((s) => s.id === cue.sfxId);
            return (
              <div key={cue.uid} style={{ ...card, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', outline: playingUid === cue.uid ? '2px solid #a78bfa' : 'none' }}>
                <strong>{def?.emoji} {def?.name}</strong>
                <label>Segundo <input style={{ ...input, width: 90 }} type="number" min={0} step={0.1} value={cue.time} onChange={(e) => setCues((prev) => prev.map((c) => c.uid === cue.uid ? { ...c, time: Number(e.target.value) || 0 } : c).sort((a, b) => a.time - b.time))} /></label>
                <span style={{ color: '#b9b4d0', fontSize: 13 }}>{cue.label}</span>
                <button style={btnGhost} onClick={() => playOne(cue.sfxId)}>Probar</button>
                <button style={{ ...btnGhost, background: '#7f1d1d' }} onClick={() => setCues((prev) => prev.filter((c) => c.uid !== cue.uid))}>Quitar</button>
              </div>
            );
          })}
          {!cues.length && <p style={{ color: '#b9b4d0' }}>Sin efectos todavía. Escribe acciones como correr, golpe o pasos y pulsa Detectar.</p>}
        </div>

        <h2 style={{ marginTop: 28 }}>Biblioteca completa (toca para probar cada uno)</h2>
        {categories.map((cat) => (
          <section key={cat}>
            <h3 style={{ color: '#a78bfa' }}>{cat}</h3>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {SFX_LIBRARY.filter((s) => s.category === cat).map((s) => (
                <button key={s.id} style={btnGhost} onClick={() => playOne(s.id)}>{s.emoji} {s.name}</button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
