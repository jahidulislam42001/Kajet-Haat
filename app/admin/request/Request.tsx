"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { askAdmin, useDoor, useWords } from "@/lib/admin";
import { useAct } from "@/lib/store";
import { Facts, Letters, Mark, Warn } from "@/components/admin/Bits";

type Asked = { name: string; email: string; status: "pending" | "approved" | "rejected"; /** The owner themself. */ own: boolean };
/** Opened from the site's own mailbox. Opening it changes nothing; the button does. */
export function Request() {
  const no = useSearchParams().get("do") === "no";
  const { t } = useWords();
  const { door } = useDoor();
  const { act, busy, trouble } = useAct();
  const [a, setA] = useState<Asked | null>(null);
  const [done, setDone] = useState(false);
  const token = () => window.location.hash.slice(1); // after the #, so it is not sent to any server by itself
  useEffect(() => { void act(async () => setA(await askAdmin("POST", "request", { token: token() }))); }, [act]);
  const decide = (yes: boolean) => act(async () => { setA(await askAdmin("POST", "request/decide", { token: token(), yes })); setDone(true); });
  if (!a) return <section className="page narrow stack"><h1>{t("New admin", "নতুন অ্যাডমিন")}</h1>{trouble ? <Warn>{trouble}</Warn> : <p role="status">{t("Loading…", "দেখছি…")}</p>}</section>;
  const yes = <button key="y" type="button" className="btn main" disabled={busy} onClick={() => decide(true)}>{a.status === "rejected" ? t("Approve now", "এখন অনুমোদন দিন") : t("Yes, approve", "হ্যাঁ, অনুমোদন দিন")}</button>;
  const reject = <button key="n" type="button" className="btn stop" disabled={busy} onClick={() => decide(false)}>{a.status === "approved" ? t("Remove as admin", "অ্যাডমিন থেকে বাদ দিন") : t("Refuse", "ফিরিয়ে দিন")}</button>;
  return (
    <section className="page narrow stack">
      <h1>{a.status === "approved" ? t(`${a.name} is now an admin`, `${a.name} এখন অ্যাডমিন`) : a.status === "rejected" ? t(`${a.name} is not an admin`, `${a.name} অ্যাডমিন নন`) : t(`${a.name} signed up as an admin`, `${a.name} অ্যাডমিন হিসেবে সাইন আপ করেছেন`)}</h1>
      <Facts rows={[[t("Name", "নাম"), a.name], [t("Email", "ইমেইল"), a.email], [t("Status", "অবস্থা"), a.status === "approved" ? <Mark key="a" tone="good">{t("Approved", "অনুমোদিত")}</Mark> : a.status === "rejected" ? <Mark key="r" tone="bad">{t("Refused", "ফিরিয়ে দেওয়া হয়েছে")}</Mark> : <Mark key="p" tone="wait">{t("Waiting", "অপেক্ষায়")}</Mark>]]} />
      {done && <p className="tip" role="status">{a.status === "approved" ? t("Done. They can log in now. If you change your mind later, use the link in the same email again.", "হয়ে গেছে। এখন লগ ইন করা যাবে। পরে মত বদলালে একই ইমেইলের লিংকে আবার চাপ দিন।") : t("Done. If you change your mind later, use the link in the same email again.", "হয়ে গেছে। পরে মত বদলালে একই ইমেইলের লিংকে আবার চাপ দিন।")}</p>}
      {a.status === "pending" && <p>{a.own ? t("This is your own email. Approve it only if you signed up yourself, just now.", "এটা আপনার নিজের ইমেইল। এইমাত্র নিজে সাইন আপ করে থাকলে তবেই অনুমোদন দিন।")
        : t("Approve only if this person told you that they signed up. The site has not checked that the email is really theirs. Admins can see people’s names, numbers and home addresses, and can ban and delete them.", "ইনি নিজে আপনাকে সাইন আপ করার কথা জানালে তবেই অনুমোদন দিন। ইমেইলটা সত্যিই তার কি না, সাইট তা যাচাই করেনি। অ্যাডমিন মানুষের নাম, নম্বর আর বাসার ঠিকানা দেখতে পান, কাউকে আটকাতে আর মুছতে পারেন।")}</p>}
      <Warn>{trouble}</Warn>
      {!done && <div className="stack">{a.status === "pending" ? (no ? [reject, yes] : [yes, reject]) : a.status === "approved" ? reject : yes}</div>}
      {done && a.own && a.status === "approved" && <Link className="btn main" href="/admin?approved=yes">{t("Log in now", "এখন লগ ইন করুন")}</Link>}
      {done && door?.local && <Letters again={a.status} />}
    </section>
  );
}
