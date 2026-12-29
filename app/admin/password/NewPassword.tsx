"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { askAdmin, useWords } from "@/lib/admin";
import { useAct } from "@/lib/store";
import { Field, Warn } from "@/components/admin/Bits";

export function NewPassword() {
  const { t } = useWords();
  const router = useRouter();
  const { act, busy, trouble } = useAct();
  const [password, setPassword] = useState("");
  return (
    <section className="page narrow stack">
      <h1>{t("Set a new password", "নতুন পাসওয়ার্ড দিন")}</h1><p>{t("You will go straight to the admin page. You will be signed out everywhere else.", "দেওয়ার পর সরাসরি অ্যাডমিন পাতায় ঢুকবেন। অন্য সব জায়গা থেকে বের হয়ে যাবেন।")}</p>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void act(async () => { await askAdmin("POST", "password", { token: window.location.hash.slice(1), password }); router.replace("/admin"); }); }}>
        <Field label={t("New password", "নতুন পাসওয়ার্ড")} type="password" required minLength={8} autoComplete="new-password" note={t("At least 8 characters", "অন্তত ৮টা অক্ষর")} value={password} onChange={(e) => setPassword(e.target.value)} />
        <Warn>{trouble}</Warn>
        <button className="btn main" disabled={busy}>{busy ? t("Saving…", "সেভ হচ্ছে…") : t("Save and sign in", "সেভ করে ঢুকুন")}</button>
        <Link className="textlink" href="/admin">{t("Go to sign in", "ঢোকার পাতায় যান")}</Link>
      </form>
    </section>
  );
}
