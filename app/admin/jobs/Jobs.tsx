"use client";
import Link from "next/link";
import { useState } from "react";
import type { AdminJob } from "@/lib/admin-types";
import { STOP_REASONS } from "@/lib/admin-words";
import { useWords } from "@/lib/admin";
import { tradeById } from "@/lib/trades";
import { Facts, Mark, Why, type Pick } from "@/components/admin/Bits";
import { JobLine, JobMark, typed } from "@/components/admin/Lines";
import { List, type Change } from "@/components/admin/List";
import { Thing } from "@/components/Thing";

function Job({ j, change, busy }: { j: AdminJob; change: Change; busy: boolean }) {
  const w = useWords(), { t, taka } = w;
  const [ask, setAsk] = useState<"stop" | "delete" | null>(null);
  const live = j.status === "open" || j.status === "accepted";
  if (ask === "stop") return (
    <Why title={t("Stop this job?", "কাজটা বন্ধ করবেন?")} note={t("The customer and the worker will both be told. The customer will also see this reason. A stopped job cannot be started again.", "ক্রেতা আর মিস্ত্রি দুজনেই জেনে যাবেন। ক্রেতা এই কারণটাও দেখবেন। বন্ধ করলে আর চালু করা যাবে না।")}
      reasons={STOP_REASONS.map((r) => t(...r))} button={t("Stop job", "কাজ বন্ধ করুন")} busy={busy} onBack={() => setAsk(null)} onSend={(reason) => void change("stop", { reason }).then((ok) => { if (ok) setAsk(null); })} />
  );
  return (
    <>
      <div className="who"><span className="entry-face" style={{ background: tradeById(j.trade)?.color }}><Thing id={j.trade} /></span><div><h2>{w.trade(j.trade)}</h2><p><JobMark j={j} /></p></div></div>
      {j.stopped && <p className="warn">{t("Reason:", "কারণ:")} {w.reason(j.stopped)}</p>}
      <Facts rows={[
        [t("Customer", "ক্রেতা"), j.customer ? <Link key="c" href={`/admin/people?q=${typed(j.customer.phone)}`}>{j.customer.name}, <span className="whole">{w.phone(j.customer.phone)}</span></Link> : t("Deleted their account", "অ্যাকাউন্ট মুছে ফেলেছেন")],
        [t("Worker", "মিস্ত্রি"), !j.worker ? (live ? t("Whoever is free first", "যে আগে পারবেন") : null) : j.worker.sample ? <span key="w" className="with-mark"><Link href={`/admin/people?q=${j.worker.id}`}>{j.worker.name}</Link> <Mark tone="demo">{t("Sample", "নমুনা")}</Mark></span>
          : <span key="w">{j.worker.phone ? <Link href={`/admin/people?q=${typed(j.worker.phone)}`}>{j.worker.name}, <span className="whole">{w.phone(j.worker.phone)}</span></Link> : j.worker.name}{!j.worker.yes && t(" (was asked)", " (ডাকা হয়েছিল)")}</span>],
        [t("Problem", "সমস্যা"), j.note], [t("Attached", "সাথে আছে"), [j.voice && t("Voice message", "মুখের কথা"), j.photo && t("Photo", "ছবি")].filter(Boolean).join(", ")], [t("Area", "এলাকা"), w.area(j.area)], [t("When", "কবে"), w.day(j.day)],
        [t("Visit fee", "আসার খরচ"), j.fee !== null && taka(j.fee)], [t("Customer paid", "ক্রেতা দিয়েছেন"), j.paid !== null && taka(j.paid)], [t("Worker got", "মিস্ত্রি পেয়েছেন"), j.got !== null && taka(j.got)], [t("Rating", "মতামত"), j.mood && w.mood(j.mood)], [t("Booked", "ডেকেছেন"), w.when(j.createdAt)],
      ]} />
      {ask === "delete" ? (
        <div className="really"><p>{t("The job will be deleted for good. It will also be taken out of the worker’s job count and earnings.", "কাজটা একেবারে মুছে যাবে। মিস্ত্রির কাজের সংখ্যা আর আয়ের হিসাব থেকেও বাদ যাবে।")}</p><button type="button" className="btn plain small" onClick={() => setAsk(null)}>{t("Cancel", "থাক")}</button><button type="button" className="btn stop small" disabled={busy} onClick={() => change("delete")}>{t("Delete", "মুছে ফেলুন")}</button></div>
      ) : (
        <div className="doings">{live ? <button type="button" className="btn plain small danger" onClick={() => setAsk("stop")}>{t("Stop job", "কাজ বন্ধ করুন")}</button> : <button type="button" className="btn plain small danger" onClick={() => setAsk("delete")}>{t("Delete", "মুছে ফেলুন")}</button>}</div>
      )}
      <p className="soft">{t("Admins cannot see home addresses, voice messages or photos either.", "বাসার ঠিকানা, মুখের কথা আর ছবি অ্যাডমিনরাও দেখতে পান না।")}</p>
    </>
  );
}
export function Jobs() {
  const { t, num, many, trade } = useWords();
  const shows: Pick[] = [
    { id: "", text: t("All", "সব") }, { id: "waiting", text: t("Waiting", "উত্তরের অপেক্ষায়"), tone: "wait" }, { id: "going", text: t("Under way", "কাজ চলছে"), tone: "live" }, { id: "done", text: t("Finished", "শেষ"), tone: "good" },
    { id: "unhappy", text: t("Unhappy customer", "ক্রেতা অখুশি"), tone: "bad" }, { id: "missed", text: t("Nobody came", "কেউ আসেননি"), tone: "bad" }, { id: "cancelled", text: t("Cancelled", "বাতিল"), tone: "off" }, { id: "sample", text: t("Sample worker", "নমুনা মিস্ত্রি"), tone: "demo" },
  ];
  return <List<AdminJob> name="jobs" title={t("Jobs", "কাজ")} count={({ total }) => t(many(total, "job", "jobs"), `${num(total)}টা`)} hint={t("Name, number or problem", "ক্রেতা বা মিস্ত্রির নাম, নম্বর, সমস্যা")} shows={shows} heads={[t("Customer", "ক্রেতা"), t("Work and area", "কাজ আর এলাকা"), t("Booked", "ডেকেছেন"), t("Status", "অবস্থা")]} label={(j) => trade(j.trade)}
    line={(j) => <JobLine j={j} />} detail={(j, change, busy) => <Job j={j} change={change} busy={busy} />} />;
}
