import { useRef, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Minimal Web Speech API hook for voice-to-text dictation.
 * Free, on-device in supported browsers (Chrome/Edge), and multilingual via `lang`.
 */
export function useSpeech(onText: (text: string) => void) {
  const recRef = useRef<any>(null);
  const [listening, setListening] = useState(false);

  const SR =
    typeof window !== "undefined"
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : undefined;
  const supported = Boolean(SR);

  const start = (lang: string) => {
    if (!SR) return;
    const rec = new SR();
    rec.lang = lang;
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) onText(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const stop = () => {
    recRef.current?.stop();
    setListening(false);
  };

  const toggle = (lang: string) => (listening ? stop() : start(lang));

  return { supported, listening, toggle };
}
