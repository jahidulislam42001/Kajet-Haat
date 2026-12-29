"use client";
import { useState } from "react";
import { Icon } from "./Icons";
import { MicButton, Speak } from "./Voice";
import { AREAS, nearestArea } from "@/lib/areas";
import { normalizePhone, showPhone, toBnDigits, toEnDigits } from "@/lib/phone";
import { tooEasy } from "@/lib/pin";
import { isKnown, signIn, useAct } from "@/lib/store";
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
export function PhotoButton({ label, onPhoto, front, sorry = "ছবিটা নেওয়া গেল না। অন্য ছবি দিন।" }: { label: string; onPhoto: (p: string) => void; front?: boolean; sorry?: string }) {
  const [note, setNote] = useState("");
  return (
    <label className="btn plain photo-btn">
      <Icon name="camera" />{note || label}
      <input type="file" accept="image/*" capture={front ? "user" : "environment"}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try { onPhoto(await shrink(f)); setNote(""); } catch { setNote(sorry); }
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

const PIN_WORDS = {
  pin: ["আপনার গোপন পিন দিন", "এই নম্বরে আগেই নাম লেখানো আছে। আপনার চার সংখ্যার গোপন পিন দিন।"],
  new: ["৪ সংখ্যার একটা গোপন পিন বানান", "চারটা সংখ্যার একটা গোপন পিন বানান। এটা মনে রাখবেন, কাউকে বলবেন না। পরে এই পিন দিয়েই ঢুকবেন।"],
  again: ["পিনটা আরেকবার দিন", "একই পিন আরেকবার দিন, যাতে ভুল না হয়।"],
} as const;

/**
 * Phone number, then a secret 4-digit PIN. A new number makes its own PIN, typed twice.
 * Give a name when the screen has already asked for one; otherwise a new person is asked here.
 */
export function PhoneCheck({ name, onDone }: { name?: string; onDone: () => unknown }) {
  const [at, setAt] = useState<"phone" | "name" | keyof typeof PIN_WORDS>("phone");
  const [phone, setPhone] = useState("");
  const [called, setCalled] = useState("");
  const [typed, setTyped] = useState("");
  const [first, setFirst] = useState("");
  const [note, setNote] = useState("");
  const { act, busy, trouble, clear } = useAct();
  const go = (to: typeof at, say = "") => { setAt(to); setTyped(""); setNote(say); };

  const look = () => {
    if (!normalizePhone(phone)) { setNote("নম্বরটা ঠিক হয়নি। ০১ দিয়ে শুরু, মোট ১১টা সংখ্যা।"); return; }
    void act(async () => { go(await isKnown(phone) ? "pin" : name === undefined ? "name" : "new"); });
  };
  const enter = async (pin: string) => {
    let inside = false;
    if (await act(async () => { await signIn(phone, pin, name ?? called); inside = true; await onDone(); })) return;
    go(inside ? "pin" : at === "again" ? "new" : at);
  };
  const type = (v: string) => {
    const d = toEnDigits(v).replace(/\D/g, "").slice(0, 4);
    setTyped(d); setNote("");
    if (d.length < 4 || busy) return;
    if (at === "new") { if (tooEasy(d)) go("new", "এই পিন সহজেই ধরা যায়। অন্য ৪টা সংখ্যা দিন।"); else { setFirst(d); go("again"); } }
    else if (at === "again" && d !== first) go("new", "দুইবার দুই রকম হয়েছে। আবার প্রথম থেকে দিন।");
    else void enter(d);
  };
  const warn = (note || trouble) && <p className="warn" role="alert">{note || trouble}</p>;

  if (at === "phone") return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); look(); }}>
      <label className="field"><span>মোবাইল নম্বর</span>
        <input className="digits" type="tel" inputMode="tel" autoComplete="tel" value={toBnDigits(phone)} onChange={(e) => { setPhone(toEnDigits(e.target.value)); setNote(""); }} placeholder="০১৭১২৩৪৫৬৭৮" /></label>
      {warn}
      <button className="btn main" disabled={busy}>{busy ? "দেখছি…" : "এরপর"}</button>
    </form>
  );
  if (at === "name") return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (called.trim().length > 1) go("new"); }}>
      <TalkBox label="এই নম্বর নতুন। আপনার নাম কী?" value={called} onChange={setCalled} autoComplete="name" />
      <button className="btn main" disabled={called.trim().length < 2}>এরপর</button>
    </form>
  );
  const [title, aloud] = PIN_WORDS[at];
  return (
    <div className="stack">
      <div className="line"><p className="soft">{toBnDigits(showPhone(normalizePhone(phone)!))}</p><Speak text={aloud} /></div>
      <label className="field"><span>{title}</span>
        <input key={at} className="digits code" type="password" inputMode="numeric" autoComplete={at === "pin" ? "current-password" : "new-password"} autoFocus readOnly={busy} value={typed} onChange={(e) => type(e.target.value)} placeholder="––––" /></label>
      {busy ? <p role="status">একটু অপেক্ষা করুন…</p> : warn || (at !== "pin" && <p className="soft">পিনটা মনে রাখবেন। কাউকে বলবেন না।</p>)}
      <button type="button" className="textlink" disabled={busy} onClick={() => { clear(); go("phone"); }}>নম্বর বদলান</button>
    </div>
  );
}
