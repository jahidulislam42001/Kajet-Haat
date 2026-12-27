"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons";
import { readAloud, useBanglaVoice } from "@/lib/speech";

/** Reads a sentence aloud for people who do not read easily. */
export function Speak({ text, wide }: { text: string; wide?: boolean }) {
  const voice = useBanglaVoice();
  const [on, setOn] = useState(false);
  useEffect(() => () => { if (on) speechSynthesis.cancel(); }, [on]);
  if (!voice) return null;
  const press = () => {
    if (on) { speechSynthesis.cancel(); setOn(false); return; }
    setOn(true);
    readAloud(text, voice, () => setOn(false));
  };
  return (
    <button type="button" className={`speak${wide ? " wide" : ""}`} data-on={on || undefined} onClick={press} aria-label="পড়ে শোনান">
      <Icon name="speak" size={26} />{wide && <span>শুনুন</span>}
    </button>
  );
}

/** Turns speech into text. Hidden in browsers that cannot do it. */
export function MicButton({ onText, label }: { onText: (t: string) => void; label: string }) {
  const [can, setCan] = useState(false);
  const [on, setOn] = useState(false);
  const [note, setNote] = useState("");
  const rec = useRef<any>(null);
  useEffect(() => {
    setCan("webkitSpeechRecognition" in window || "SpeechRecognition" in window);
    return () => rec.current?.abort();
  }, []);
  if (!can) return null;

  const press = () => {
    if (on) { rec.current?.stop(); return; }
    const W = window as any;
    const r = new (W.SpeechRecognition ?? W.webkitSpeechRecognition)();
    r.lang = "bn-BD"; r.interimResults = false; r.maxAlternatives = 1;
    r.onresult = (e: any) => { setNote(""); onText(e.results[0][0].transcript); };
    r.onerror = (e: any) => setNote(
      e.error === "not-allowed" || e.error === "service-not-allowed" ? "মাইক চালু করতে ফোনের অনুমতি দিন।"
        : e.error === "aborted" ? "" : "শোনা গেল না। আবার চাপ দিয়ে বলুন।");
    r.onend = () => setOn(false);
    rec.current = r; setNote(""); setOn(true);
    try { r.start(); } catch { setOn(false); }
  };
  return (
    <>
      <button type="button" className="mic" data-on={on || undefined} onClick={press} aria-label={label}><Icon name={on ? "stop" : "mic"} size={30} /></button>
      {(on || note) && <span className="mic-note" role="status">{on ? "শুনছি, বলুন" : note}</span>}
    </>
  );
}

const LONGEST = 30;
/** Records up to 30 seconds, so a customer can explain a problem without typing. */
export function Recorder({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const [left, setLeft] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const clock = useRef<ReturnType<typeof setInterval>>(undefined);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; clearInterval(clock.current); if (rec.current?.state === "recording") rec.current.stop(); };
  }, []);

  const start = async () => {
    setNote("");
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setNote("মাইক চালু হয়নি। ফোনের অনুমতি দিন, অথবা নিচে লিখুন।"); return; }
    const parts: Blob[] = [];
    const r = new MediaRecorder(stream, { audioBitsPerSecond: 24_000 });
    r.ondataavailable = (e) => parts.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(clock.current);
      if (gone.current) return;
      setLeft(null);
      const f = new FileReader();
      f.onload = () => onChange(String(f.result));
      f.readAsDataURL(new Blob(parts, { type: r.mimeType }));
    };
    rec.current = r; r.start();
    let s = LONGEST; setLeft(s);
    clock.current = setInterval(() => { s -= 1; setLeft(s); if (s <= 0 && r.state === "recording") r.stop(); }, 1000);
  };

  if (value) return (
    <div className="recorded">
      <audio controls src={value} />
      <button type="button" className="btn plain small" onClick={() => onChange(null)}>আবার বলব</button>
    </div>
  );
  const on = left !== null;
  return (
    <div className="recorder">
      <button type="button" className="bigmic" data-on={on || undefined} onClick={on ? () => rec.current?.stop() : start} aria-label={on ? "বলা শেষ" : "বলা শুরু করুন"}>
        <Icon name={on ? "stop" : "mic"} size={56} />
        {on && <i style={{ transform: `scaleX(${left / LONGEST})` }} />}
      </button>
      <p role="status">{on ? "বলা শেষ হলে আবার চাপ দিন" : note || "চাপ দিয়ে সমস্যার কথা বলুন"}</p>
    </div>
  );
}
