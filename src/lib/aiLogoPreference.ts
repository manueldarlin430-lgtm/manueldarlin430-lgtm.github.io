import { useCallback, useEffect, useState } from 'react';

export const HIDE_AI_LOGO_STORAGE_KEY = 'nexoverse-hide-ai-logo';
export const HIDE_AI_LOGO_LABEL = 'Ocultar logo de IA';
export const HIDE_AI_LOGO_HELP_TEXT =
  'Solicita al proveedor generar sin logo. En Pollinations gratuito su marca puede seguir apareciendo; no se recorta ni se tapa.';

const HIDE_AI_LOGO_EVENT = 'nexoverse:hide-ai-logo-changed';

let memoryHideAiLogoFallback: boolean | null = null;

/**
 * Lee la preferencia global «Ocultar logo de IA» desde localStorage.
 * Activada por defecto (true). Solo aplica a nuevas generaciones.
 */
export function getHideAiLogoPreference(): boolean {
  if (typeof window === 'undefined') {
    return memoryHideAiLogoFallback ?? true;
  }
  try {
    const raw = window.localStorage.getItem(HIDE_AI_LOGO_STORAGE_KEY);
    if (raw === null) return memoryHideAiLogoFallback ?? true;
    if (raw === 'false' || raw === '0') return false;
    if (raw === 'true' || raw === '1') return true;
    return true;
  } catch {
    return memoryHideAiLogoFallback ?? true;
  }
}

export function setHideAiLogoPreference(enabled: boolean): boolean {
  const normalized = Boolean(enabled);
  memoryHideAiLogoFallback = normalized;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HIDE_AI_LOGO_STORAGE_KEY, normalized ? 'true' : 'false');
    } catch {
      // Ignore storage quota/privacy mode errors
    }
    try {
      window.dispatchEvent(
        new CustomEvent<boolean>(HIDE_AI_LOGO_EVENT, { detail: normalized })
      );
    } catch {
      // Ignore CustomEvent issues in constrained environments
    }
  }
  return normalized;
}

export function useHideAiLogoPreference(): [boolean, (next: boolean) => void] {
  const [hideAiLogo, setLocalState] = useState<boolean>(() => getHideAiLogoPreference());

  useEffect(() => {
    setLocalState(getHideAiLogoPreference());

    const handleCustom = (ev: Event) => {
      const detail = (ev as CustomEvent<boolean>).detail;
      if (typeof detail === 'boolean') {
        setLocalState(detail);
      } else {
        setLocalState(getHideAiLogoPreference());
      }
    };

    const handleStorage = (ev: StorageEvent) => {
      if (ev.key === HIDE_AI_LOGO_STORAGE_KEY) {
        setLocalState(getHideAiLogoPreference());
      }
    };

    window.addEventListener(HIDE_AI_LOGO_EVENT, handleCustom);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(HIDE_AI_LOGO_EVENT, handleCustom);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const update = useCallback((next: boolean) => {
    const saved = setHideAiLogoPreference(next);
    setLocalState(saved);
  }, []);

  return [hideAiLogo, update];
}
