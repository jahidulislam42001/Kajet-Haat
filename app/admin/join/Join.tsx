"use client";
import Link from "next/link";
import { useState } from "react";
import { askAdmin, useDoor, useWords } from "@/lib/admin";
import { toEnDigits } from "@/lib/phone";
import { useAct } from "@/lib/store";
import { Field, Letters, Warn } from "@/components/admin/Bits";

export function Join() {
  const { t, digits } = useWords();
  const ends: Record<string, [string, string]> = {
    pending: [t("Request sent", "অনুরোধ পাঠানো হয়েছে"), t("Your name has gone to the Kajer Haat mailbox. We will email you when you are approved. Then sign in with your email and password.", "কাজের হাটের ইমেইলে আপনার নাম গেছে। অনুমোদন হলে আপনাকে ইমেইলে জানাব। তারপর নিজের ইমেইল আর পাসওয়ার্ড দিয়ে ঢুকবেন।")],
    exists: [t("You already have an account", "আপনার অ্যাকাউন্ট আগেই আছে"), t("Sign in with your email and password. If you forgot the password, get a new one from the sign-in page.", "নিজের ইমেইল আর পাসওয়ার্ড দিয়ে ঢুকুন। পাসওয়ার্ড মনে না থাকলে ঢোকার পাতা থেকে নতুন নিন।")],
    rejected: [t("Your request was not accepted", "অনুরোধটা রাখা গেল না"), t("This email cannot be used for an admin account.", "এই ইমেইল দিয়ে অ্যাডমিন হওয়া যাবে না।")],
  };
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
    <section className="page narrow stack"><h1>{ends[end][0]}</h1><p>{ends[end][1]}</p><Link className="btn main" href="/admin">{t("Go to sign in", "ঢোকার পাতায় যান")}</Link>{door?.local && <Letters again={end} />}</section>
  );
  if (ticket) return (
    <section className="page narrow stack">
      <h1>{t("Enter the code from your email", "ইমেইলের কোডটা দিন")}</h1><p>{t("A 6-digit code was sent to ", "")}<b>{email}</b>{t(". Check your spam folder too.", " ঠিকানায় ৬ সংখ্যার একটা কোড গেছে। স্প্যাম ফোল্ডারও দেখুন।")}</p>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void act(async () => setEnd((await askAdmin("POST", "signup/code", { ticket, code })).status)); }}>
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
      <h1>{t("Want to be an admin?", "অ্যাডমিন হতে চান?")}</h1><p>{t("An admin account is separate from a customer or worker account. Send a request and Kajer Haat will approve it.", "অ্যাডমিন অ্যাকাউন্ট আলাদা, ক্রেতা বা মিস্ত্রির মতো নয়। অনুরোধ পাঠালে কাজের হাট অনুমোদন দেবে।")}</p>
      {door && !door.mail && <p className="warn">{t("Sending emails is not set up yet, so new admins cannot join right now.", "ইমেইল পাঠানোর ব্যবস্থা এখনো চালু হয়নি, তাই এখন নতুন অ্যাডমিন নেওয়া যাচ্ছে না।")}</p>}
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <Field label={t("Name", "নাম")} required minLength={2} maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label={t("Email", "ইমেইল")} type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label={t("Choose a password", "পাসওয়ার্ড বানান")} type="password" required minLength={8} autoComplete="new-password" note={t("At least 8 characters", "অন্তত ৮টা অক্ষর")} value={password} onChange={(e) => setPassword(e.target.value)} />
        <Warn>{trouble}</Warn>
        <button className="btn main" disabled={busy || door?.mail === false}>{busy ? t("Sending…", "পাঠাচ্ছি…") : t("Next", "এরপর")}</button>
        <Link className="textlink" href="/admin">{t("Already an admin? Sign in", "আগে থেকেই অ্যাডমিন? ঢুকুন")}</Link>
      </form>
    </section>
  );
}
