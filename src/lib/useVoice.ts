"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Browser speech in, browser speech out. No keys: uses the Web Speech API built into Chrome.
 * In "loop" mode the mic opens again by itself after every reply, so a whole page can be done by voice.
 */

type Heard = { text: string; confidence: number };

/* eslint-disable @typescript-eslint/no-explicit-any */
type Recognition = any;

export type VoiceState = "off" | "listening" | "speaking" | "unsupported";

export function useVoice(onHeard: (h: Heard) => void, lang = "hi-IN") {
  const [state, setState] = useState<VoiceState>("off");
  const [interim, setInterim] = useState("");
  const rec = useRef<Recognition | null>(null);
  const loop = useRef(false);
  const speaking = useRef(false);
  const silence = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handler = useRef(onHeard);
  handler.current = onHeard;

  const clearSilence = () => {
    if (silence.current) clearTimeout(silence.current);
    silence.current = null;
  };

  const speak = useCallback(
    (text: string) =>
      new Promise<void>((resolve) => {
        const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
        if (!synth || !text) return resolve();
        speaking.current = true;
        setState("speaking");
        try {
          rec.current?.abort();
        } catch {}
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        const voice = synth.getVoices().find((v) => v.lang === lang) ?? synth.getVoices().find((v) => v.lang.startsWith(lang.slice(0, 2)));
        if (voice) u.voice = voice;
        u.rate = 0.95;
        const done = () => {
          speaking.current = false;
          resolve();
          if (loop.current) start();
          else setState("off");
        };
        u.onend = done;
        u.onerror = done;
        synth.speak(u);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang],
  );

  const start = useCallback(() => {
    const SR = typeof window !== "undefined" ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition : null;
    if (!SR) {
      setState("unsupported");
      return;
    }
    if (speaking.current) return;
    try {
      rec.current?.abort();
    } catch {}
    const r: Recognition = new SR();
    r.lang = lang;
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    let gotFinal = false;
    r.onresult = (e: any) => {
      clearSilence();
      let text = "";
      let final = false;
      let confidence = 0;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          final = true;
          confidence = e.results[i][0].confidence ?? 0;
        }
      }
      setInterim(text);
      if (final) {
        gotFinal = true;
        setInterim("");
        handler.current({ text: text.trim(), confidence });
      }
    };
    r.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        loop.current = false;
        setState("off");
        handler.current({ text: "", confidence: -1 });
      }
    };
    r.onend = () => {
      clearSilence();
      // Restart only if nothing was heard; after a command the reply restarts the mic.
      if (loop.current && !speaking.current && !gotFinal) start();
      else if (!loop.current && !speaking.current) setState("off");
    };
    rec.current = r;
    setState("listening");
    // After 8 seconds of silence, stop and tell her how to start again.
    silence.current = setTimeout(() => {
      loop.current = false;
      try {
        r.abort();
      } catch {}
      handler.current({ text: "", confidence: -2 });
    }, 8000);
    try {
      r.start();
    } catch {}
  }, [lang]);

  const begin = useCallback(() => {
    loop.current = true;
    start();
  }, [start]);

  const stop = useCallback(() => {
    loop.current = false;
    clearSilence();
    try {
      rec.current?.abort();
    } catch {}
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    speaking.current = false;
    setState("off");
  }, []);

  /** Says something first, then starts listening (and keeps looping), all from one tap. */
  const beginWith = useCallback(
    (text: string) => {
      loop.current = true;
      void speak(text);
    },
    [speak],
  );

  /** Call after handling a command that has no spoken reply, to keep listening. */
  const listenAgain = useCallback(() => {
    if (loop.current && !speaking.current) start();
  }, [start]);

  useEffect(() => () => stop(), [stop]);

  return { state, interim, begin, beginWith, stop, speak, listenAgain, active: () => loop.current };
}
