"use client";
import Link from "next/link";
import { useState } from "react";
import { askAdmin, setWaiting, useDoor, useWaiting, useWords, type Waiting } from "@/lib/admin";
import { useAct } from "@/lib/store";
import { Field, Letters, Warn } from "@/components/admin/Bits";
import { Sign } from "@/components/admin/Sign";
import { Ways } from "@/components/admin/Ways";

/** After signing up: where it stands. It changes by itself when the owner decides. */
function Where({ w, children }: { w: Waiting; children: React.ReactNode }) {
  const { t } = useWords();
  const yes = w.status === "approved", no = w.status === "rejected";
  const steps = [
    { text: t("You signed up", "সাইন আপ করেছেন"), tone: "good", icon: "check" },
    no ? { text: t("The owner did not approve it", "মালিক অনুমোদন দেননি"), tone: "bad", icon: "ban" } : yes ? { text: t("The owner approved you", "মালিক অনুমোদন দিয়েছেন"), tone: "good", icon: "check" } : { text: t("The owner is deciding", "মালিকের অনুমোদন বাকি"), tone: "wait", icon: "clock" },
    ...(no ? [] : [{ text: t("Log in", "লগ ইন করুন"), tone: yes ? "live" : "off", icon: "key" }]),
  ];
  return (
    <section className="page narrow stack">
      <div className="stack" role="status">
        <h1>{yes ? t("You are approved as an admin", "আপনি অ্যাডমিন হিসেবে অনুমোদন পেয়েছেন") : no ? t("Not approved", "অনুমোদন হয়নি") : t("Waiting for approval", "অনুমোদনের অপেক্ষায়")}</h1>
        <p>{yes ? <>{t("Now log in with ", "এখন ")}<b>{w.email}</b>{t(" and the password you chose.", " আর আপনার দেওয়া পাসওয়ার্ড দিয়ে লগ ইন করুন।")}</>
          : no ? <>{t("The owner did not approve ", "মালিক ")}<b>{w.email}</b>{t(" as an admin.", " ঠিকানাটা অ্যাডমিন হিসেবে অনুমোদন দেননি।")}</>
          : <>{t("The owner got an email about you. When they approve, this page will tell you, and we will also write to ", "আপনার কথা জানিয়ে মালিককে ইমেইল পাঠানো হয়েছে। অনুমোদন দিলে এই পাতাতেই দেখবেন, আর ইমেইলও যাবে এই ঠিকানায়: ")}<b>{w.email}</b>{t(".", "")}</>}</p>
      </div>
      <ol className="steps">{steps.map((s) => <li key={s.text} data-tone={s.tone}><span className="sign-face" data-tone={s.tone}><Sign name={s.icon} size={20} /></span>{s.text}</li>)}</ol>
      {yes ? <Link className="btn main" href="/admin">{t("Log in now", "এখন লগ ইন করুন")}</Link> : <button type="button" className="textlink" onClick={() => setWaiting(null)}>{t("Sign up with another email", "অন্য ইমেইল দিয়ে সাইন আপ")}</button>}
      {children}
    </section>
  );
}

export function SignUp() {
  const { t } = useWords();
  const { door } = useDoor();
  const waiting = useWaiting();
  const { act, busy, trouble } = useAct();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [differ, setDiffer] = useState(false);
  const wrong = differ && password !== again;
  const send = () => {
    setDiffer(true);
    if (password !== again) return;
    void act(async () => { const r = await askAdmin("POST", "signup", { name, email, password }); setPassword(""); setAgain(""); setDiffer(false); setWaiting({ ticket: r.ticket, email: email.trim(), status: r.status }); });
  };

  if (waiting) return <Where w={waiting}>{door?.local && <Letters again={waiting.ticket + waiting.status} />}</Where>;
  return (
    <section className="page narrow stack">
      <Ways />
      {door && !door.mail && <p className="warn">{t("Sending emails is not set up yet, so nobody can sign up right now.", "ইমেইল পাঠানোর ব্যবস্থা এখনো চালু হয়নি, তাই এখন সাইন আপ করা যাচ্ছে না।")}</p>}
      <form className="stack" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <Field label={t("Full name", "পুরো নাম")} required minLength={2} maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label={t("Email", "ইমেইল")} type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label={t("Choose a password", "পাসওয়ার্ড বানান")} type="password" required minLength={8} autoComplete="new-password" note={t("At least 8 characters", "অন্তত ৮টা অক্ষর")} value={password} onChange={(e) => setPassword(e.target.value)} />
        <Field label={t("Confirm password", "পাসওয়ার্ডটা আবার লিখুন")} type="password" required autoComplete="new-password" aria-invalid={wrong || undefined} value={again} onChange={(e) => setAgain(e.target.value)} />
        <Warn>{wrong ? t("The two passwords are not the same.", "দুই জায়গার পাসওয়ার্ড এক হয়নি।") : trouble}</Warn>
        <button className="btn main" disabled={busy || door?.mail === false}>{busy ? t("Sending…", "পাঠাচ্ছি…") : t("Submit", "জমা দিন")}</button>
        <p className="soft">{t("The owner gets an email and decides. You can log in after they approve.", "মালিকের কাছে ইমেইল যাবে। তিনি অনুমোদন দিলে লগ ইন করতে পারবেন।")}</p>
      </form>
    </section>
  );
}
