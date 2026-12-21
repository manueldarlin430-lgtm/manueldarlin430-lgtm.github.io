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
