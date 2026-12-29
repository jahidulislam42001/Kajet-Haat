"use client";
import { useState } from "react";
import type { AdminMe } from "@/lib/admin-types";
import { askAdmin, useDoor, useWords } from "@/lib/admin";
import { useAct } from "@/lib/store";
import { Field, Head, Initial, Warn } from "@/components/admin/Bits";
import { PhotoButton } from "@/components/Forms";

export function Profile() {
  const me = useDoor().door?.me;
  return me ? <Form key={me.id} me={me} /> : null;
}
function Form({ me }: { me: AdminMe }) {
  const { t } = useWords();
  const { act, busy, trouble } = useAct();
  const [name, setName] = useState(me.name);
  const [role, setRole] = useState(me.role);
  const [phone, setPhone] = useState(me.phone);
  const [photo, setPhoto] = useState(me.photo);
  const [saved, setSaved] = useState(false);
  const edit = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => { set(e.target.value); setSaved(false); };
  return (
    <section className="page desk">
      <Head title={t("My profile", "আমার প্রোফাইল")} about={t("How the other admins see you. Nobody else can see this.", "অন্য অ্যাডমিনরা আপনাকে যেভাবে দেখেন। আর কেউ এটা দেখতে পান না।")} />
      <form className="box form" onSubmit={(e) => { e.preventDefault(); void act(async () => { const r = await askAdmin("PUT", "me", { name, role, phone, photo }); setPhoto(r.me.photo); setSaved(true); }); }}>
        <div className="who"><Initial name={name || me.name} photo={photo} /><div className="pair"><PhotoButton label={photo ? t("Change photo", "ছবি বদলান") : t("Add photo", "ছবি দিন")} sorry={t("Could not use that photo. Try another.", "ছবিটা নেওয়া গেল না। অন্য ছবি দিন।")} front onPhoto={(p) => { setPhoto(p); setSaved(false); }} />{photo && <button type="button" className="textlink" onClick={() => { setPhoto(null); setSaved(false); }}>{t("Remove photo", "ছবি সরান")}</button>}</div></div>
        <Field label={t("Name", "নাম")} required minLength={2} maxLength={60} autoComplete="name" value={name} onChange={edit(setName)} />
        <Field label={t("Role", "দায়িত্ব")} maxLength={60} placeholder={t("For example: looks after workers", "যেমন: মিস্ত্রিদের দেখাশোনা")} value={role} onChange={edit(setRole)} />
        <Field label={t("Mobile number", "মোবাইল নম্বর")} type="tel" maxLength={20} autoComplete="tel" value={phone} onChange={edit(setPhone)} />
        <Field label={t("Email", "ইমেইল")} value={me.email} readOnly note={t("The email cannot be changed, because you were approved with it.", "ইমেইল বদলানো যায় না, কারণ এটা দিয়েই অনুমোদন হয়েছে।")} />
        <Warn>{trouble}</Warn>
        {saved && <p className="tip" role="status">{t("Saved.", "সেভ হয়েছে।")}</p>}
        <button className="btn main" disabled={busy}>{busy ? t("Saving…", "সেভ হচ্ছে…") : t("Save", "সেভ করুন")}</button>
      </form>
      <Password />
      <button type="button" className="textlink" onClick={() => void act(() => askAdmin("DELETE", "login"))}>{t("Log out", "লগ আউট")}</button>
    </section>
  );
}
function Password() {
  const { t } = useWords();
  const { act, busy, trouble } = useAct();
  const [old, setOld] = useState("");
  const [password, setPassword] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <details className="box more">
      <summary>{t("Change password", "পাসওয়ার্ড বদলান")}</summary>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void act(async () => { setSaved(false); await askAdmin("POST", "me/password", { old, password }); setOld(""); setPassword(""); setSaved(true); }); }}>
        <Field label={t("Current password", "এখনকার পাসওয়ার্ড")} type="password" required autoComplete="current-password" value={old} onChange={(e) => setOld(e.target.value)} />
        <Field label={t("New password", "নতুন পাসওয়ার্ড")} type="password" required minLength={8} autoComplete="new-password" note={t("At least 8 characters", "অন্তত ৮টা অক্ষর")} value={password} onChange={(e) => setPassword(e.target.value)} />
        <Warn>{trouble}</Warn>
        {saved && <p className="tip" role="status">{t("Password changed. You are logged out on every other phone and computer.", "পাসওয়ার্ড বদলেছে। অন্য সব ফোন আর কম্পিউটার থেকে বের হয়ে গেছেন।")}</p>}
        <button className="btn plain" disabled={busy}>{t("Change password", "পাসওয়ার্ড বদলান")}</button>
      </form>
    </details>
  );
}
