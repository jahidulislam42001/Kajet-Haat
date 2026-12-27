"use client";
import { useEffect, useState } from "react";

const findVoice = () => speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("bn")) ?? null;

/** The device's Bangla voice, or null when it has none. Buttons that read aloud hide themselves without one. */
export function useBanglaVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const look = () => setVoice(findVoice());
    look();
    speechSynthesis.addEventListener("voiceschanged", look);
    return () => speechSynthesis.removeEventListener("voiceschanged", look);
  }, []);
  return voice;
}
export function readAloud(text: string, voice: SpeechSynthesisVoice, onEnd: () => void) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice; u.lang = voice.lang; u.rate = 0.92;
  u.onend = onEnd; u.onerror = onEnd;
  speechSynthesis.speak(u);
}
