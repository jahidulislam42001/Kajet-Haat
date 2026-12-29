"use client";
import Link from "next/link";
import { useState } from "react";
import { askAdmin, useWords, type Door } from "@/lib/admin";
import { useAct } from "@/lib/store";
import { Field, Letters, Warn } from "./Bits";

export function Enter({ door }: { door: Door }) {
  const { t } = useWords();
  const { act, busy, trouble, clear } = useAct();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgot, setForgot] = useState(false);
  const [sent, setSent] = useState(0);
  const turn = (f: boolean) => { setForgot(f); setSent(0); clear(); };
  const box = <Field label={t("Email", "ইমেইল")} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />;
  return (
    <section className="page narrow stack">
      <h1>{forgot ? t("Forgot your password?", "পাসওয়ার্ড ভুলে গেছেন?") : t("Admin sign in", "অ্যাডমিন হিসেবে ঢুকুন")}</h1>
      {forgot ? (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void act(async () => { await askAdmin("POST", "forgot", { email }); setSent(Date.now()); }); }}>
          <p>{t("Enter your email. We will send a link to set a new password.", "আপনার ইমেইল দিন। নতুন পাসওয়ার্ড দেওয়ার একটা লিংক পাঠাব।")}</p>
          {box}<Warn>{trouble}</Warn>
          {sent > 0 && <p className="tip" role="status">{t("If this email has an admin account, the link is on its way. Check your spam folder too.", "এই ইমেইলে অ্যাডমিন অ্যাকাউন্ট থাকলে লিংকটা চলে গেছে। স্প্যাম ফোল্ডারও দেখুন।")}</p>}
          <button className="btn main" disabled={busy}>{busy ? t("Sending…", "পাঠাচ্ছি…") : t("Send link", "লিংক পাঠান")}</button>
          <button type="button" className="textlink" onClick={() => turn(false)}>{t("Go back", "ফিরে যান")}</button>
        </form>
      ) : (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void act(() => askAdmin("POST", "login", { email, password })); }}>
          {box}
          <Field label={t("Password", "পাসওয়ার্ড")} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Warn>{trouble}</Warn>
          <button className="btn main" disabled={busy}>{busy ? t("Checking…", "দেখছি…") : t("Sign in", "ঢুকুন")}</button>
          <div className="line"><Link className="textlink" href="/admin/join">{t("Want to be an admin?", "অ্যাডমিন হতে চান?")}</Link><button type="button" className="textlink" onClick={() => turn(true)}>{t("I forgot my password", "পাসওয়ার্ড ভুলে গেছি")}</button></div>
        </form>
      )}
      {door.local && !forgot && (
        <div className="tip stack">
          <p>{t("This is running on your own computer. You can look around without a password. The real site does not have this button.", "এটা আপনার নিজের কম্পিউটারে চলছে। পাসওয়ার্ড ছাড়াই ঘুরে দেখতে পারেন। আসল সাইটে এই বোতাম থাকবে না।")}</p>
          <button type="button" className="btn plain small" disabled={busy} onClick={() => act(() => askAdmin("POST", "demo"))}>{t("Sign in as demo admin", "ডেমো অ্যাডমিন হিসেবে ঢুকুন")}</button>
        </div>
      )}
      {door.local && forgot && sent > 0 && <Letters again={sent} />}
    </section>
  );
}
