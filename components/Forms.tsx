"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons";
import { MicButton } from "./Voice";
import { AREAS, nearestArea } from "@/lib/areas";
import { normalizePhone, showPhone, toBnDigits, toEnDigits } from "@/lib/phone";
import { bn } from "@/lib/words";

/** A text box with a microphone inside, so nobody has to type. */
export function TalkBox({ label, value, onChange, hint, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void; hint?: string; autoComplete?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="talkbox">
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={hint} autoComplete={autoComplete} maxLength={120} />
        <MicButton label={`${label} মুখে বলুন`} onText={(t) => onChange(t.trim())} />
      </span>
    </label>
  );
}

export function AreaPicker({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const [note, setNote] = useState("");
  const locate = () => {
    setNote("খুঁজছি…");
    if (!navigator.geolocation) { setNote("এই ফোনে জায়গা খোঁজা যাচ্ছে না। নিচ থেকে বেছে নিন।"); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const a = nearestArea(p.coords.latitude, p.coords.longitude);
        if (a) { setNote(""); onPick(a.id); } else setNote("আপনার এলাকায় এখনো আমরা নেই। নিচ থেকে একটা বেছে নিন।");
      },
      () => setNote("জায়গা পাওয়া গেল না। নিচ থেকে বেছে নিন।"), { timeout: 10_000 });
  };
  return (
    <div className="areas">
      <button type="button" className="btn plain" onClick={locate}><Icon name="pin" />আমি যেখানে আছি</button>
      {note && <p role="status">{note}</p>}
      <div className="area-list">
        {AREAS.map((a) => (
          <button type="button" key={a.id} className="area" aria-pressed={a.id === value} onClick={() => onPick(a.id)}>
            {a.bn}{a.id === value && <Icon name="check" />}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Makes a photo small enough to keep: 640 pixels at most. */
async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 640 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.72);
}
export function PhotoButton({ label, onPhoto, front }: { label: string; onPhoto: (p: string) => void; front?: boolean }) {
  const [note, setNote] = useState("");
  return (
    <label className="btn plain photo-btn">
      <Icon name="camera" />{note || label}
      <input type="file" accept="image/*" capture={front ? "user" : "environment"}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try { onPhoto(await shrink(f)); setNote(""); } catch { setNote("ছবিটা নেওয়া গেল না। অন্য ছবি দিন।"); }
        }} />
    </label>
  );
}

/** Tap notes to add up money, the way you count it into someone's hand. */
export function Notes({ value, onChange }: { value: number; onChange: React.Dispatch<React.SetStateAction<number>> }) {
  return (
    <div className="money">
      <output>{bn(value)} <small>টাকা</small></output>
      <div className="notes">
        {[1000, 500, 100, 50].map((n) => (
          <button type="button" key={n} className={`note n${n}`} onClick={() => onChange((v) => Math.min(v + n, 200_000))} aria-label={`${bn(n)} টাকা যোগ করুন`}>{bn(n)}</button>
        ))}
      </div>
      <button type="button" className="textlink" onClick={() => onChange(0)} disabled={!value}>আবার শুরু থেকে গুনুন</button>
    </div>
  );
}

/**
 * Phone number, then a code. No message is really sent yet: the code drops in at the top
 * of the screen, marked as a sample. The back end will send a real SMS instead.
 */
export function PhoneCheck({ onDone }: { onDone: (phone: string) => void }) {
  const [phone, setPhone] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const send = () => {
    const p = normalizePhone(phone);
    if (!p) { setNote("নম্বরটা ঠিক হয়নি। ০১ দিয়ে শুরু, মোট ১১টা সংখ্যা।"); return; }
    setNote(""); setTyped(""); setCode(""); setSent(p);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCode(String(1000 + Math.floor(Math.random() * 9000))), 1100);
  };
  const type = (v: string) => {
    const d = toEnDigits(v).replace(/\D/g, "").slice(0, 4);
    setTyped(d); setNote("");
    if (d.length === 4) {
      if (code && d === code) onDone(sent!);
      else { setNote("কোড মিলছে না। মেসেজটা আবার দেখুন।"); setTyped(""); }
    }
  };

  if (!sent) return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <label className="field"><span>মোবাইল নম্বর</span>
        <input className="digits" type="tel" inputMode="tel" autoComplete="tel" value={toBnDigits(phone)} onChange={(e) => setPhone(toEnDigits(e.target.value))} placeholder="০১৭১২৩৪৫৬৭৮" /></label>
      {note && <p className="warn" role="alert">{note}</p>}
      <button className="btn main">কোড পাঠান</button>
    </form>
  );
  return (
    <div className="stack">
      {code && <div className="sms" role="status"><b>নমুনা মেসেজ</b><span>কাজের হাট: আপনার কোড <strong>{toBnDigits(code)}</strong></span></div>}
      <label className="field"><span>{toBnDigits(showPhone(sent))} নম্বরে আসা ৪ সংখ্যার কোড</span>
        <input className="digits code" type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus value={toBnDigits(typed)} onChange={(e) => type(e.target.value)} placeholder="––––" /></label>
      {note && <p className="warn" role="alert">{note}</p>}
      <button type="button" className="textlink" onClick={() => { setSent(null); setCode(""); setNote(""); }}>নম্বর বদলান</button>
    </div>
  );
}
