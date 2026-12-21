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

function Root() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  if (hash === '#generadores') return <FreeGeneratorsPanel />;
  if (hash === '#efectos') return <SfxPanel />;
  return (
    <>
      <App />
      <button type="button" onClick={instalarEnOtroTelefono} style={{...pill, bottom: 110, border: 0, cursor: 'pointer'}}>📲 Instalar en otro teléfono</button>
      <a href="#efectos" style={{...pill, bottom: 62}}>🔊 Efectos de sonido</a>
      <a href="#generadores" style={{...pill, bottom: 14}}>🎨 Generadores gratis</a>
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
