import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceStatus = 'idle' | 'listening';

export interface VoiceLanguageOption {
  code: string;
  label: string;
}

export const VOICE_LANGUAGES: VoiceLanguageOption[] = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'en-IN', label: 'English (IN)' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'mr-IN', label: 'Marathi' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'de-DE', label: 'German' },
  { code: 'pt-BR', label: 'Portuguese' },
  { code: 'ar-SA', label: 'Arabic' },
  { code: 'zh-CN', label: 'Chinese' },
  { code: 'ja-JP', label: 'Japanese' },
  { code: 'ko-KR', label: 'Korean' },
];

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionLike, ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((this: SpeechRecognitionLike, ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: ((this: SpeechRecognitionLike, ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

function getDefaultLanguage(): string {
  if (typeof navigator === 'undefined') return 'en-US';
  const raw = navigator.language;
  if (!raw) return 'en-US';
  const exact = VOICE_LANGUAGES.find((item) => item.code.toLowerCase() === raw.toLowerCase());
  if (exact) return exact.code;
  const base = raw.split('-')[0].toLowerCase();
  const partial = VOICE_LANGUAGES.find((item) => item.code.toLowerCase().startsWith(`${base}-`));
  return partial ? partial.code : raw;
}

function mapRecognitionError(code: string): string {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission was denied. Please allow microphone access in your browser settings and try again.';
    case 'audio-capture':
      return 'No microphone was detected. Please connect a microphone and try again.';
    case 'no-speech':
      return 'No speech was detected. Click the microphone and try speaking clearly.';
    case 'network':
      return 'Speech recognition failed due to a network issue. Please check your connection and try again.';
    case 'language-not-supported':
      return 'The selected voice language is not supported by this browser. Try switching to English.';
    default:
      return 'Voice input encountered an error. Please try again or type your message.';
  }
}

function joinTranscript(base: string, spoken: string): string {
  const trimmedBase = base.trimEnd();
  const trimmedSpoken = spoken.trim();
  if (!trimmedBase) return trimmedSpoken;
  if (!trimmedSpoken) return trimmedBase;
  return `${trimmedBase} ${trimmedSpoken}`;
}

interface UseSpeechRecognitionOptions {
  onTranscript: (combinedText: string) => void;
}

export interface UseSpeechRecognitionResult {
  isSupported: boolean;
  status: VoiceStatus;
  language: string;
  setLanguage: (lang: string) => void;
  error: string;
  clearError: () => void;
  start: (currentText: string) => void;
  stop: () => void;
  toggle: (currentText: string) => void;
}

export function useSpeechRecognition({
  onTranscript,
}: UseSpeechRecognitionOptions): UseSpeechRecognitionResult {
  const [isSupported] = useState<boolean>(() => getSpeechRecognitionConstructor() !== null);
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [language, setLanguageState] = useState<string>(() => getDefaultLanguage());
  const [error, setError] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const sessionIdRef = useRef(0);
  const baseTextRef = useRef('');
  const onTranscriptRef = useRef(onTranscript);
  const manualStopRef = useRef(false);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const stopInternal = useCallback((abort: boolean) => {
    sessionIdRef.current += 1;
    manualStopRef.current = true;
    const active = recognitionRef.current;
    recognitionRef.current = null;
    if (active) {
      active.onstart = null;
      active.onresult = null;
      active.onerror = null;
      active.onend = null;
      try {
        if (abort) {
          active.abort();
        } else {
          active.stop();
        }
      } catch {
        // Ignore already-stopped recognition errors
      }
    }
    setStatus('idle');
  }, []);

  const stop = useCallback(() => {
    stopInternal(false);
  }, [stopInternal]);

  const start = useCallback(
    (currentText: string) => {
      const Ctor = getSpeechRecognitionConstructor();
      if (!Ctor) {
        setError(
          "Voice input isn't supported in this browser. Please use Chrome, Edge, or Safari.",
        );
        return;
      }

      if (recognitionRef.current) {
        stopInternal(true);
      }

      setError('');
      manualStopRef.current = false;
      baseTextRef.current = currentText;

      const sessionId = sessionIdRef.current + 1;
      sessionIdRef.current = sessionId;

      try {
        const recognition = new Ctor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = language;

        recognition.onstart = () => {
          if (sessionIdRef.current !== sessionId) return;
          setStatus('listening');
        };

        recognition.onresult = (event) => {
          if (sessionIdRef.current !== sessionId) return;

          let finalText = '';
          let interimText = '';

          for (let i = 0; i < event.results.length; i += 1) {
            const result = event.results[i];
            const transcript = result[0]?.transcript ?? '';
            if (result.isFinal) {
              finalText += `${transcript} `;
            } else {
              interimText += transcript;
            }
          }

          const combinedSpoken = `${finalText} ${interimText}`.replace(/\s+/g, ' ').trim();
          onTranscriptRef.current(joinTranscript(baseTextRef.current, combinedSpoken));
        };

        recognition.onerror = (event) => {
          if (sessionIdRef.current !== sessionId) return;
          if (event.error === 'aborted' && manualStopRef.current) return;
          setError(mapRecognitionError(event.error));
          stopInternal(true);
        };

        recognition.onend = () => {
          if (sessionIdRef.current !== sessionId) return;
          recognitionRef.current = null;
          setStatus('idle');
        };

        recognitionRef.current = recognition;
        setStatus('listening');
        recognition.start();
      } catch {
        recognitionRef.current = null;
        setStatus('idle');
        setError('Could not start voice recognition. Please check your microphone permissions.');
      }
    },
    [language, stopInternal],
  );

  const toggle = useCallback(
    (currentText: string) => {
      if (status === 'listening') {
        stop();
      } else {
        start(currentText);
      }
    },
    [status, start, stop],
  );

  const setLanguage = useCallback(
    (nextLang: string) => {
      setLanguageState(nextLang);
      if (recognitionRef.current) {
        stopInternal(true);
      }
    },
    [stopInternal],
  );

  const clearError = useCallback(() => {
    setError('');
  }, []);

  useEffect(() => {
    return () => {
      stopInternal(true);
    };
  }, [stopInternal]);

  return {
    isSupported,
    status,
    language,
    setLanguage,
    error,
    clearError,
    start,
    stop,
    toggle,
  };
}
