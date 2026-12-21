import { useCallback, useRef, useState } from 'react';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionInstance;

export function useSpeechInput(onTranscript: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const isSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: SpeechCtor }).SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: SpeechCtor }).webkitSpeechRecognition
    );

  const toggle = useCallback(() => {
    setErrorMsg(null);
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const Ctor =
      (window as unknown as { SpeechRecognition?: SpeechCtor }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: SpeechCtor }).webkitSpeechRecognition;

    if (!Ctor) {
      setErrorMsg('El dictado por voz no está disponible en este navegador. Puedes escribir directamente.');
      return;
    }

    try {
      const rec = new Ctor();
      rec.lang = 'es-ES';
      rec.continuous = true;
      rec.interimResults = false;
      rec.onresult = (ev) => {
        let added = '';
        for (let i = 0; i < ev.results.length; i++) {
          const t = ev.results[i]?.[0]?.transcript || '';
          if (t) added += (added ? ' ' : '') + t;
        }
        if (added) onTranscript(added);
      };
      rec.onerror = () => {
        setErrorMsg('No se pudo activar el micrófono. Revisa el permiso o escribe tu texto.');
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setErrorMsg('No se pudo iniciar el dictado en este dispositivo.');
      setIsListening(false);
    }
  }, [isListening, onTranscript]);

  return { isListening, isSupported, errorMsg, toggle };
}
