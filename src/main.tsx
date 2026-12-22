import './lib/spanishVoice.ts';
import {createRoot} from 'react-dom/client';
import {useEffect, useState} from 'react';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import FreeGeneratorsPanel from './views/FreeGeneratorsPanel.tsx';
import SfxPanel from './views/SfxPanel.tsx';
import './index.css';

const pill: React.CSSProperties = {
  position: 'fixed', right: 14, zIndex: 9999, background: '#7c3aed', color: '#fff',
  borderRadius: 999, padding: '10px 14px', fontWeight: 800, textDecoration: 'none',
  boxShadow: '0 8px 24px rgba(0,0,0,.45)', fontFamily: 'system-ui, sans-serif', fontSize: 14,
};

const APP_URL = 'https://manueldarlin430-lgtm.github.io/';
async function instalarEnOtroTelefono() {
  const texto = 'Instala NEXO UNIDO gratis en tu teléfono:\n\nAndroid (Chrome): abre el enlace, toca el menú ⋮ y elige «Instalar app» o «Añadir a pantalla de inicio».\n\niPhone (Safari): abre el enlace, toca Compartir y elige «Añadir a pantalla de inicio».\n\nEnlace: ' + APP_URL;
  try {
    /* la guía se muestra abajo y el enlace se copia */
  } catch { /* el usuario canceló compartir */ return; }
  try { void navigator.clipboard?.writeText(APP_URL).catch(() => {}); } catch { /* sin portapapeles */ }
  const fondo = document.createElement('div'); fondo.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:20px;font-family:system-ui,sans-serif'; fondo.innerHTML = '<div style="background:#17102b;color:#fff;border:2px solid #7c3aed;border-radius:20px;max-width:520px;padding:24px;line-height:1.55"><h2 style="margin:0 0 12px">Instalar en otro telefono (gratis)</h2><p><b>Android (Chrome):</b> abre el enlace, toca el menu de tres puntos y elige Instalar app.</p><p><b>iPhone (Safari):</b> abre el enlace, toca Compartir y elige Anadir a pantalla de inicio.</p><p style="word-break:break-all;color:#c4b5fd">' + APP_URL + '</p><p>El enlace quedo copiado para enviarlo al otro telefono.</p><button id="nexo-cerrar-instalar" style="background:#7c3aed;color:#fff;border:0;border-radius:999px;padding:12px 22px;font-weight:800;cursor:pointer">Entendido</button></div>'; document.body.appendChild(fondo); fondo.querySelector('#nexo-cerrar-instalar')?.addEventListener('click', () => fondo.remove()); fondo.addEventListener('click', (e) => { if (e.target === fondo) fondo.remove(); }); void(texto + '\n\nEl enlace quedó copiado para pegarlo y enviarlo al otro teléfono.');
}

const flecha: React.CSSProperties = {width:42,height:42,borderRadius:999,border:'1px solid rgba(255,255,255,.35)',background:'rgba(124,58,237,.55)',color:'#fff',fontSize:20,lineHeight:1,cursor:'pointer',backdropFilter:'blur(6px)',boxShadow:'0 4px 14px rgba(0,0,0,.35)'}; function Flechas(){return (<><style>{`.nx-flechas{position:fixed;top:70px;left:10px;z-index:9999;display:flex;gap:6px}@media(min-width:1024px){.nx-flechas{left:272px;top:72px}}@media(max-width:1699px){main{padding-top:56px!important}}`}</style><div className="nx-flechas"><button type="button" aria-label="Atrás" title="Atrás" onClick={()=>window.history.back()} style={flecha}>←</button><button type="button" aria-label="Adelante" title="Adelante" onClick={()=>window.history.forward()} style={flecha}>→</button></div></>);} function Root() {
  const [hash, setHash] = useState(() => window.location.hash);
  const [menuAbierto, setMenuAbierto] = useState(false);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  if (hash === '#generadores') return <><Flechas /><FreeGeneratorsPanel /></>;
  if (hash === '#efectos') return <><Flechas /><SfxPanel /></>;
  return (
    <>
      <App /><Flechas />
      <div style={{position: 'fixed', right: 14, bottom: 84, zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8}}>
        {menuAbierto && (
          <nav aria-label="Más opciones" style={{display: 'flex', flexDirection: 'column', gap: 6, background: 'rgba(23,16,43,.97)', border: '1px solid #7c3aed', borderRadius: 16, padding: 8, boxShadow: '0 12px 32px rgba(0,0,0,.5)'}}>
            <a href="/nexo.html" style={{...pill, position: 'static', textAlign: 'left'}}>🎬🎵 NEXO UNIDO: video + música</a>
            <button type="button" onClick={() => {setMenuAbierto(false); void instalarEnOtroTelefono();}} style={{...pill, position: 'static', textAlign: 'left', border: 0, cursor: 'pointer'}}>📲 Instalar en otro teléfono</button>
      <a href="#efectos" onClick={() => setMenuAbierto(false)} style={{...pill, position: 'static', textAlign: 'left'}}>🔊 Efectos de sonido</a>
      <a href="#generadores" onClick={() => setMenuAbierto(false)} style={{...pill, position: 'static', textAlign: 'left'}}>🎨 Generadores gratis</a>
          <div style={{borderTop:'1px solid rgba(255,255,255,.25)',paddingTop:6,display:'flex',flexDirection:'column',gap:6}}><span style={{color:'#fff',fontFamily:'system-ui, sans-serif',fontSize:12,fontWeight:800,padding:'0 6px'}}>Mis aplicaciones</span><span style={{color:'#ddd6fe',fontFamily:'system-ui, sans-serif',fontSize:11,padding:'0 6px'}}>Herramientas aparte dentro de NexoVerse, sin mezclar datos ni pedir contraseñas. Se abren en línea con servidores gratis, sin pago ni claves secretas. Si no hay internet, revisa tu conexión e inténtalo de nuevo.</span><a href="https://manueldarlin430-lgtm.github.io/business-ai/" target="_blank" rel="noreferrer" onClick={()=>setMenuAbierto(false)} style={{...pill,position:'static',textAlign:'left',padding:'7px 12px',fontSize:13}}>💼 BUSINESS AI</a><a href="https://github.com/manueldarlin430-lgtm/lirin-ai/releases/download/v1.1/LIRIN-AI.apk" onClick={()=>setMenuAbierto(false)} style={{...pill,position:'static',textAlign:'left',padding:'7px 12px',fontSize:13}}>⬇️ LIRIN AI (app; en línea pronto)</a></div></nav>
        )}
        <button type="button" aria-expanded={menuAbierto} aria-label={menuAbierto ? 'Cerrar menú de opciones' : 'Abrir menú de opciones'} onClick={() => setMenuAbierto((abierto) => !abierto)} style={{...pill, position: 'static', border: 0, cursor: 'pointer', padding: '9px 13px'}}>{menuAbierto ? '✕ Cerrar' : '☰ Más'}</button>
      </div>
    </>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <Root />
    </ErrorBoundary>,
  );
}
