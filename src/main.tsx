import {createRoot} from 'react-dom/client';
import {useEffect, useState} from 'react';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import FreeGeneratorsPanel from './views/FreeGeneratorsPanel.tsx';
import './index.css';

function Root() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  if (hash === '#generadores') return <FreeGeneratorsPanel />;
  return (
    <>
      <App />
      <a
        href="#generadores"
        style={{
          position: 'fixed', right: 14, bottom: 14, zIndex: 9999,
          background: '#7c3aed', color: '#fff', borderRadius: 999,
          padding: '10px 14px', fontWeight: 800, textDecoration: 'none',
          boxShadow: '0 8px 24px rgba(0,0,0,.45)', fontFamily: 'system-ui, sans-serif', fontSize: 14,
        }}
      >
        🎨 Generadores gratis
      </a>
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
