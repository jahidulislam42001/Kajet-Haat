"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { AdminDid, Letter } from "@/lib/admin-types";
import { reasonToSave } from "@/lib/admin-words";
import { useAsk, useWords } from "@/lib/admin";
import { Sign } from "./Sign";

/** The top of every page: what it is called and what it is for. */
export const Head = ({ title, about, children }: { title: string; about: string; children?: React.ReactNode }) => <header className="page-top"><div><h1>{title}</h1><p>{about}</p></div>{children}</header>;

/** A photo, or the first letter of the name. */
export const Initial = ({ name, photo }: { name: string; photo?: string | null }) =>
  photo ? <img src={photo} alt="" className="initial photo" /> : <span className="initial" aria-hidden="true">{[...name.trim()][0]}</span>;

/** What a colour means is written once, in app/admin/admin.css. Without a tone it is grey: over, or nothing to do. */
export type Tone = "wait" | "live" | "good" | "bad" | "demo" | "off";
export const Mark = ({ tone, children }: { tone?: Tone; children: React.ReactNode }) => <span className="mark" data-tone={tone}>{children}</span>;

type Asked = { label: string; note?: string } & React.InputHTMLAttributes<HTMLInputElement>;
/** A password can be looked at with the eye. It is covered again when the form is sent. */
function Secret({ label, note, ...input }: Asked) {
  const { t } = useWords();
  const id = useId(), box = useRef<HTMLInputElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const form = box.current?.form, cover = () => setSeen(false);
    form?.addEventListener("submit", cover);
    return () => form?.removeEventListener("submit", cover);
  }, []);
  const says = seen ? t("Hide password", "পাসওয়ার্ড লুকান") : t("Show password", "পাসওয়ার্ড দেখুন");
  return (
    <div className="field"><label htmlFor={id}>{label}</label>
      <div className="secret">
        <input {...input} ref={box} id={id} type={seen ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby={note && `${id}-note`} />
        <button type="button" aria-label={says} title={says} onMouseDown={(e) => e.preventDefault()} onClick={() => setSeen(!seen)}><Sign name={seen ? "hidden" : "eye"} size={23} /></button>
      </div>
      {note && <small id={`${id}-note`} className="soft">{note}</small>}
    </div>
  );
}
export function Field({ label, note, ...input }: Asked) {
  if (input.type === "password") return <Secret label={label} note={note} {...input} />;
  return <label className="field"><span>{label}</span><input {...input} />{note && <small className="soft">{note}</small>}</label>;
}
export const Warn = ({ children }: { children?: string }) => (children ? <p className="warn" role="alert">{children}</p> : null);

/** Something they have been waiting to hear. */
export const News = ({ tone, icon, title, children }: { tone: Tone; icon: string; title: string; children: React.ReactNode }) => (
  <div className="news" data-tone={tone} role="status"><Sign name={icon} size={24} /><div><b>{title}</b><p>{children}</p></div></div>
);

export const Facts = ({ rows }: { rows: [string, React.ReactNode][] }) => (
  <dl className="facts">{rows.filter(([, v]) => v !== null && v !== undefined && v !== "" && v !== false).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
);

/** Something could not be fetched. */
export function Broken({ text, retry }: { text: string; retry: () => unknown }) {
  const { t } = useWords();
  return <section className="page narrow empty"><h1>{t("Cannot show this right now", "এখন দেখানো যাচ্ছে না")}</h1><p>{text}</p><button type="button" className="btn main" onClick={() => void retry()}>{t("Try again", "আবার চেষ্টা করুন")}</button></section>;
}

/** A sheet that slides up on a phone and stands in the middle of a bigger screen. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const { t } = useWords();
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  return (
    <dialog ref={box} className="sheet book" aria-label={label} onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
      <div className="sheet-in">
        <button type="button" className="btn plain small icon sheet-x" onClick={() => box.current?.close()} aria-label={t("Close", "বন্ধ করুন")}><Sign name="close" /></button>
        {children}
      </div>
    </dialog>
  );
}

/** Asks for a reason before something the other person will be told about. They read it in Bangla. */
export function Why({ title, note, reasons, button, busy, onSend, onBack }: { title: string; note: string; reasons: string[]; button: string; busy: boolean; onSend: (reason: string) => void; onBack: () => void }) {
  const { t, lang } = useWords();
  const [text, setText] = useState("");
  const own = lang === "en" && text.trim().length > 2 && !reasons.includes(text.trim());
  return (
    <form className="stack ask-why" onSubmit={(e) => { e.preventDefault(); onSend(reasonToSave(text)); }}>
      <h3>{title}</h3><p>{note}</p>
      <div className="chips">{reasons.map((r) => <button type="button" key={r} aria-pressed={text === r} onClick={() => setText(r)}>{r}</button>)}</div>
      <label className="field"><span>{t("Reason", "কারণ")}</span><textarea rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Pick one above, or write your own", "ওপর থেকে বেছে নিন, অথবা নিজে লিখুন")} />{own && <small className="soft">They will see this exactly as you write it, so Bangla is easier for them. The ready-made reasons are shown to them in Bangla.</small>}</label>
      <div className="pair"><button type="button" className="btn plain small" onClick={onBack}>{t("Cancel", "থাক")}</button><button className="btn stop small" disabled={busy || text.trim().length < 3}>{button}</button></div>
    </form>
  );
}
/** Asks for a few digits to be typed before something that cannot be undone. */
export function Sure({ title, note, label, right, button, busy, onSend, onBack }: { title: string; note: string; label: string; right: (typed: string) => boolean; button: string; busy: boolean; onSend: (typed: string) => void; onBack: () => void }) {
  const { t } = useWords();
  const [text, setText] = useState("");
  return (
    <form className="stack ask-why" onSubmit={(e) => { e.preventDefault(); if (right(text)) onSend(text); }}>
      <h3>{title}</h3><p>{note}</p>
      <Field label={label} inputMode="numeric" autoComplete="off" maxLength={12} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="pair"><button type="button" className="btn plain small" onClick={onBack}>{t("Cancel", "থাক")}</button><button className="btn stop small" disabled={busy || !right(text)}>{button}</button></div>
    </form>
  );
}

export function Pages({ page, pages, go }: { page: number; pages: number; go: (n: number) => void }) {
  const { t, num } = useWords();
  if (pages < 2) return null;
  return (
    <nav className="pages" aria-label={t("Pages", "পাতা")}>
      <button type="button" className="btn plain small" disabled={page < 2} onClick={() => go(page - 1)}>{t("Previous", "আগের পাতা")}</button>
      <span>{t(`Page ${num(page)} of ${num(pages)}`, `${num(pages)} পাতার ${num(page)} নম্বর`)}</span>
      <button type="button" className="btn plain small" disabled={page >= pages} onClick={() => go(page + 1)}>{t("Next", "পরের পাতা")}</button>
    </nav>
  );
}

/** Read as a sentence: who, what they did, and to whom. */
const DID: Record<string, readonly [en: string, bn: string]> = {
  hide: ["hid", "সাইট থেকে লুকিয়েছেন"], show: ["brought back", "সাইটে আবার দেখিয়েছেন"],
  ban: ["banned", "আটকে দিয়েছেন"], unban: ["unbanned", "আবার চালু করেছেন"], check: ["checked the number of", "নম্বর যাচাই করেছেন"], uncheck: ["undid the number check of", "নম্বর যাচাই তুলে নিয়েছেন"],
  stop: ["stopped the job", "কাজ বন্ধ করেছেন"], clear: ["deleted from the database:", "ডাটাবেজ থেকে মুছেছেন"],
  approve: ["approved the admin account of", "অ্যাডমিন বানিয়েছেন"], reject: ["refused the admin account of", "অ্যাডমিন হতে দেননি"], remove: ["took away the admin access of", "অ্যাডমিন থেকে বাদ দিয়েছেন"],
  "delete person": ["deleted the account of", "অ্যাকাউন্ট মুছে ফেলেছেন"], "delete job": ["deleted the job", "কাজ মুছে ফেলেছেন"], "delete admin": ["deleted the admin account of", "অ্যাডমিন অ্যাকাউন্ট মুছে ফেলেছেন"],
};
const SIGNS: Record<string, [sign: string, tone: Tone]> = {
  ban: ["ban", "bad"], unban: ["undo", "good"], check: ["check", "good"], uncheck: ["undo", "off"], stop: ["ban", "bad"], delete: ["trash", "bad"], clear: ["trash", "bad"],
  approve: ["shield", "good"], reject: ["ban", "bad"], remove: ["ban", "bad"], show: ["eye", "demo"], hide: ["hidden", "demo"],
};
export function Did({ l }: { l: AdminDid }) {
  const w = useWords(), { t } = w;
  const did = DID[l.action] ?? DID[`${l.action} ${l.kind}`] ?? [l.action, l.action], [sign, tone] = SIGNS[l.action] ?? ["log", "off"];
  const target = l.kind === "job" && l.about ? w.job(l.about, l.target) : l.kind === "data" ? `${w.shelf(l.about)}, ${t(w.num(l.count), `${w.num(l.count)}টা`)}` : l.kind === "sample" ? `${l.target} (${t("sample", "নমুনা")})` : l.target;
  return (
    <li className="row did"><span className="sign-face" data-tone={tone}><Sign name={sign} /></span>
      <div className="row-words"><p><b>{l.who || t("The owner", "মালিক")}</b> {t(did[0], `${did[1]}:`)} <b>{target}</b></p>
        <p className="row-more"><time dateTime={new Date(l.at).toISOString()}>{w.when(l.at)}</time>{l.reason && <span>{t("Reason:", "কারণ:")} {w.reason(l.reason)}</span>}</p></div>
    </li>
  );
}

/** On your own computer emails are not sent. They are shown here, so signing up can be tried from start to end. */
export function Letters({ again }: { again: unknown }) {
  const { t } = useWords();
  const { data } = useAsk<{ letters: Letter[] }>(`letters?${encodeURIComponent(String(again))}`);
  if (!data?.letters.length) return null;
  return (
    <aside className="letters">
      <p className="soft">{t("This is running on your own computer, so emails are not really sent. On the real site these emails would go out:", "এটা আপনার নিজের কম্পিউটারে চলছে, তাই ইমেইল সত্যি যায় না। আসল সাইটে এই ইমেইলগুলো যেত:")}</p>
      {data.letters.slice(0, 3).map((l) => (
        <article key={l.at + l.subject}>
          <small>{l.to}</small><b>{l.subject}</b>
          {l.lines.map((line) => <p key={line}>{line}</p>)}
          {l.links.length > 0 && <div className="pair">{l.links.map((k) => <a key={k.href} className="btn plain small" href={k.href.replace(/^https?:\/\/[^/]+/, "")}>{k.text}</a>)}</div>}
        </article>
      ))}
    </aside>
  );
}
