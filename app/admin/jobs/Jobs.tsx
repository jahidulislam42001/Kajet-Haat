"use client";
import Link from "next/link";
import { useState } from "react";
import type { AdminJob } from "@/lib/admin-types";
import { STOP_REASONS } from "@/lib/admin-words";
import { useWords } from "@/lib/admin";
import { Facts, Mark, Why } from "@/components/admin/Bits";
import { jobFace, JobMark, personLink } from "@/components/admin/Lines";
import { List, RowWords, type Tools } from "@/components/admin/List";
import { Menu } from "@/components/admin/Menu";
import { Sign } from "@/components/admin/Sign";

const isLive = (j: AdminJob) => j.status === "open" || j.status === "accepted";
const contactOf = (j: AdminJob) => (j.customer && j.worker ? `/admin/contacts?q=${j.customer.phone.replace("+88", "")}` : null);

function Row({ j, tools }: { j: AdminJob; tools: Tools }) {
  const w = useWords(), { t } = w, { open } = tools, title = w.job(j.trade, j.customer?.name ?? ""), contact = contactOf(j);
  return (
    <>
      {jobFace(j.trade)}
      <RowWords name={title} marks={<><JobMark status={j.status} stopped={j.stopped} />{j.worker?.sample && <Mark tone="demo">{t("Sample worker", "নমুনা মিস্ত্রি")}</Mark>}{j.mood === 1 && <Mark tone="bad">{w.mood(1)}</Mark>}</>} onOpen={() => open()}>
        <p className="row-more"><span>{j.worker ? t(`Worker: ${j.worker.name}`, `মিস্ত্রি: ${j.worker.name}`) : t("No worker yet", "এখনো মিস্ত্রি নেই")}</span><span>{w.area(j.area)}</span><span>{t(`Booked ${w.when(j.createdAt)}`, `ডেকেছেন ${w.when(j.createdAt)}`)}</span></p>
        {j.note && <p className="row-more aside">{j.note}</p>}
        {j.stopped && <p className="row-why">{t("Reason:", "কারণ:")} {w.reason(j.stopped)}</p>}
      </RowWords>
      <div className="row-doings">
        {isLive(j) && <button type="button" className="btn plain small danger" onClick={() => open("stop")} aria-label={t(`Stop: ${title}`, `বন্ধ করুন: ${title}`)}>{t("Stop", "বন্ধ করুন")}</button>}
        <Menu label={t(`More for ${title}`, `${title}, আরও`)} items={[
          { text: t("See everything", "সব দেখুন"), icon: "eye", onPick: () => open() }, j.customer && { text: t("Find the customer", "ক্রেতাকে খুঁজুন"), icon: "user", href: personLink(j.customer) },
          j.worker && (j.worker.phone || j.worker.sample) && { text: t("Find the worker", "মিস্ত্রিকে খুঁজুন"), icon: "jobs", href: personLink(j.worker) }, contact && { text: t("Who they are in touch with", "ক্রেতার যোগাযোগ"), icon: "contacts", href: contact },
          !isLive(j) && "line", !isLive(j) && { text: t("Delete job", "কাজ মুছুন"), icon: "trash", danger: true, onPick: () => open("delete") },
        ]} />
      </div>
    </>
  );
}
/** The customer's photo of the problem. It deletes itself 14 days after the job. */
function Photo({ url }: { url: string }) {
  const { t } = useWords();
  const [gone, setGone] = useState(false);
  return gone ? <p className="soft">{t("The photo has been deleted.", "ছবিটা মুছে গেছে।")}</p> : <img className="shown-photo" src={url} alt={t("The customer’s photo of the problem", "ক্রেতার দেওয়া সমস্যার ছবি")} onError={() => setGone(true)} />;
}
function Job({ j, tools, ask }: { j: AdminJob; tools: Tools; ask: string }) {
  const w = useWords(), { t, taka } = w, { change, busy, open } = tools, live = isLive(j);
  if (ask === "stop") return (
    <Why title={t("Stop this job?", "কাজটা বন্ধ করবেন?")} note={t("The customer and the worker will both be told. The customer will also see this reason. A stopped job cannot be started again.", "ক্রেতা আর মিস্ত্রি দুজনেই জেনে যাবেন। ক্রেতা এই কারণটাও দেখবেন। বন্ধ করলে আর চালু করা যাবে না।")}
      reasons={STOP_REASONS.map((r) => t(...r))} button={t("Stop job", "কাজ বন্ধ করুন")} busy={busy} onBack={() => open()} onSend={(reason) => void change("stop", t("The job is stopped.", "কাজটা বন্ধ করা হলো।"), { reason })} />
  );
  return (
    <>
      <div className="who">{jobFace(j.trade)}<div><h2>{w.trade(j.trade)}</h2><p><JobMark status={j.status} stopped={j.stopped} /></p></div></div>
      {j.stopped && <p className="warn">{t("Reason:", "কারণ:")} {w.reason(j.stopped)}</p>}
      <Facts rows={[
        [t("Customer", "ক্রেতা"), j.customer ? <Link key="c" href={personLink(j.customer)}>{j.customer.name}, <span className="whole">{w.phone(j.customer.phone)}</span></Link> : t("Deleted their account", "অ্যাকাউন্ট মুছে ফেলেছেন")],
        [t("Worker", "মিস্ত্রি"), !j.worker ? (live ? t("Whoever is free first", "যে আগে পারবেন") : null) : j.worker.sample ? <span key="w" className="with-mark"><Link href={personLink(j.worker)}>{j.worker.name}</Link> <Mark tone="demo">{t("Sample", "নমুনা")}</Mark></span>
          : <span key="w">{j.worker.phone ? <Link href={personLink(j.worker)}>{j.worker.name}, <span className="whole">{w.phone(j.worker.phone)}</span></Link> : j.worker.name}{!j.worker.yes && t(" (was asked)", " (ডাকা হয়েছিল)")}</span>],
        [t("Problem", "সমস্যা"), j.note], [t("Voice message", "মুখের কথা"), j.voice && <span key="v" className="shy"><Sign name="lock" size={14} />{t("Left one, sound hidden", "আছে, আওয়াজ গোপন")}</span>], [t("Area", "এলাকা"), w.area(j.area)], [t("Home address", "বাসার ঠিকানা"), j.address], [t("When", "কবে"), w.day(j.day)],
        [t("Visit fee", "আসার খরচ"), j.fee !== null && taka(j.fee)], [t("Customer paid", "ক্রেতা দিয়েছেন"), j.paid !== null && taka(j.paid)], [t("Worker got", "মিস্ত্রি পেয়েছেন"), j.got !== null && taka(j.got)], [t("Rating", "মতামত"), j.mood && w.mood(j.mood)], [t("Booked", "ডেকেছেন"), w.when(j.createdAt)],
      ]} />
      {j.photo && <Photo key={j.photo} url={j.photo} />}
      {ask === "delete" ? (
        <div className="really"><p>{t("The job will be deleted for good. It will also be taken out of the worker’s job count and earnings.", "কাজটা একেবারে মুছে যাবে। মিস্ত্রির কাজের সংখ্যা আর আয়ের হিসাব থেকেও বাদ যাবে।")}</p><button type="button" className="btn plain small" onClick={() => open()}>{t("Cancel", "থাক")}</button><button type="button" className="btn stop small" disabled={busy} onClick={() => change("delete", t("The job is deleted.", "কাজটা মুছে ফেলা হলো।"))}>{t("Delete", "মুছে ফেলুন")}</button></div>
      ) : (
        <div className="doings">{live ? <button type="button" className="btn plain small danger" onClick={() => open("stop")}>{t("Stop job", "কাজ বন্ধ করুন")}</button> : <button type="button" className="btn plain small danger" onClick={() => open("delete")}>{t("Delete", "মুছে ফেলুন")}</button>}</div>
      )}
    </>
  );
}
export function Jobs() {
  const { t, num, many, trade } = useWords();
  return <List<AdminJob> name="jobs" title={t("Jobs", "কাজ")} about={t("Every booking on the site. Stop or delete what does not belong here.", "সাইটের সব ডাক এখানে। যেটা থাকার কথা নয়, সেটা বন্ধ করুন বা মুছুন।")} count={({ total }) => t(many(total, "job", "jobs"), `${num(total)}টা`)} hint={t("Name, number or problem", "ক্রেতা বা মিস্ত্রির নাম, নম্বর, সমস্যা")} label={(j) => trade(j.trade)}
    shows={[["", t("All jobs", "সব কাজ")], ["waiting", t("Waiting for an answer", "উত্তরের অপেক্ষায়")], ["going", t("Under way", "কাজ চলছে")], ["done", t("Finished", "শেষ")], ["unhappy", t("Unhappy customer", "ক্রেতা অখুশি")], ["missed", t("Nobody came", "কেউ আসেননি")], ["cancelled", t("Cancelled", "বাতিল")], ["sample", t("Sample worker", "নমুনা মিস্ত্রি")]]}
    row={(j, tools) => <Row j={j} tools={tools} />} detail={(j, tools, view) => <Job j={j} tools={tools} ask={view} />} />;
}
