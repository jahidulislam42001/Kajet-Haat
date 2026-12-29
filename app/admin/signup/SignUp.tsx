"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { askAdmin, useDoor, useWords } from "@/lib/admin";
import { toEnDigits } from "@/lib/phone";
import { useAct } from "@/lib/store";
import { Field, Letters, Warn } from "@/components/admin/Bits";
import { Ways } from "@/components/admin/Ways";

export function SignUp() {
  const { t, digits } = useWords();
  const ends: Record<string, [string, string]> = {
    pending: [t("Waiting for approval", "অনুমোদনের অপেক্ষায়"), t("Your email is confirmed. The owner has been asked to approve it, and you will get an email when that is done. Then you can log in.", "আপনার ইমেইল যাচাই হয়েছে। মালিকের কাছে অনুমোদন চাওয়া হয়েছে, হয়ে গেলে ইমেইল পাবেন। তারপর লগ ইন করতে পারবেন।")],
    exists: [t("You already have an account", "আপনার অ্যাকাউন্ট আগেই আছে"), t("Log in with your email and password. If you forgot the password, press “I forgot my password” there.", "নিজের ইমেইল আর পাসওয়ার্ড দিয়ে লগ ইন করুন। পাসওয়ার্ড মনে না থাকলে সেখানে “পাসওয়ার্ড ভুলে গেছি” লেখায় চাপ দিন।")],
    rejected: [t("Not approved", "অনুমোদন হয়নি"), t("This email cannot be used for an admin account.", "এই ইমেইল দিয়ে অ্যাডমিন হওয়া যাবে না।")],
  };
  const router = useRouter();
  const { door } = useDoor();
  const { act, busy, trouble, clear } = useAct();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ticket, setTicket] = useState("");
  const [code, setCode] = useState("");
  const [end, setEnd] = useState("");
  const send = () => act(async () => { setTicket((await askAdmin("POST", "signup", { name, email, password })).ticket); setCode(""); });

  if (end) return (
    <section className="page narrow stack"><h1>{ends[end][0]}</h1><p>{ends[end][1]}</p><Link className="btn main" href="/admin">{t("Log in", "লগ ইন")}</Link>{door?.local && <Letters again={end} />}</section>
  );
  if (ticket) return (
    <section className="page narrow stack">
      <h1>{t("Enter the code from your email", "ইমেইলের কোডটা দিন")}</h1><p>{t("A 6-digit code was sent to ", "")}<b>{email}</b>{t(". Check your spam folder too.", " ঠিকানায় ৬ সংখ্যার একটা কোড গেছে। স্প্যাম ফোল্ডারও দেখুন।")}</p>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void act(async () => { const r = await askAdmin("POST", "signup/code", { ticket, code }); if (r.me) router.replace("/admin"); else setEnd(r.status); }); }}>
        <label className="field"><span>{t("Code", "কোড")}</span><input className="digits code" inputMode="numeric" autoComplete="one-time-code" autoFocus value={digits(code)} onChange={(e) => setCode(toEnDigits(e.target.value).replace(/\D/g, "").slice(0, 6))} /></label>
        <Warn>{trouble}</Warn>
        <button className="btn main" disabled={busy || code.length < 6}>{busy ? t("Checking…", "দেখছি…") : t("Next", "এরপর")}</button>
        <div className="line"><button type="button" className="textlink" onClick={() => { setTicket(""); clear(); }}>{t("Change email", "ইমেইল বদলান")}</button><button type="button" className="textlink" disabled={busy} onClick={() => void send()}>{t("Send a new code", "নতুন কোড পাঠান")}</button></div>
      </form>
      {door?.local && <Letters again={ticket} />}
    </section>
  );
  return (
    <section className="page narrow stack">
      <Ways />
      {door && !door.mail && <p className="warn">{t("Sending emails is not set up yet, so nobody can sign up right now.", "ইমেইল পাঠানোর ব্যবস্থা এখনো চালু হয়নি, তাই এখন সাইন আপ করা যাচ্ছে না।")}</p>}
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <Field label={t("Name", "নাম")} required minLength={2} maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label={t("Email", "ইমেইল")} type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label={t("Choose a password", "পাসওয়ার্ড বানান")} type="password" required minLength={8} autoComplete="new-password" note={t("At least 8 characters", "অন্তত ৮টা অক্ষর")} value={password} onChange={(e) => setPassword(e.target.value)} />
        <Warn>{trouble}</Warn>
        <button className="btn main" disabled={busy || door?.mail === false}>{busy ? t("Sending…", "পাঠাচ্ছি…") : t("Sign up", "সাইন আপ")}</button>
      </form>
    </section>
  );
}
