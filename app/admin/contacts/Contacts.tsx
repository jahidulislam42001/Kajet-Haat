"use client";
import Link from "next/link";
import type { AdminJob, Contact } from "@/lib/admin-types";
import { useAsk, useWords } from "@/lib/admin";
import { Facts, Warn } from "@/components/admin/Bits";
import { jobFace, JobMark, nameOf, personLink, Tie } from "@/components/admin/Lines";
import { List, type Tools } from "@/components/admin/List";
import { Menu } from "@/components/admin/Menu";
import { Sign } from "@/components/admin/Sign";

/** How far it went between them: only asked, or they have each other's number. */
const reached = (x: Contact, t: (en: string, bn: string) => string) => (x.worker.sample ? t("No real number", "আসল নম্বর নেই") : x.numbers ? t("Have each other’s number", "একে অন্যের নম্বর পেয়েছেন") : t("Numbers not shared", "নম্বর দেওয়া হয়নি"));

function Row({ x, tools }: { x: Contact; tools: Tools }) {
  const w = useWords(), { t, num, many } = w, both = t(`${nameOf(x, "customer", w)} and ${nameOf(x, "worker", w)}`, `${nameOf(x, "customer", w)} আর ${nameOf(x, "worker", w)}`);
  return (
    <>
      <Tie x={x} />
      <div className="tie-words">
        <p className="marks"><JobMark status={x.status} stopped={x.stopped} /></p>
        <p>{t(`${many(x.jobs, "booking", "bookings")}, last one ${w.when(x.last)}`, `${num(x.jobs)} বার ডেকেছেন, শেষবার ${w.when(x.last)}`)}</p>
        <p>{reached(x, t)}</p>
        {x.voices > 0 && <p className="shy"><Sign name="lock" size={14} /><span>{t(`${many(x.voices, "voice message", "voice messages")}, sound hidden`, `মুখের কথা ${num(x.voices)}টা, আওয়াজ গোপন`)}</span></p>}
      </div>
      <div className="row-doings">
        <button type="button" className="btn plain small row-open" onClick={() => tools.open()} aria-label={t(`See the jobs between ${both}`, `${both}, দুজনের কাজ দেখুন`)}>{t("See jobs", "কাজ দেখুন")}</button>
        <Menu label={t(`More for ${both}`, `${both}, আরও`)} items={[
          x.customer.phone && { text: t("Find the customer", "ক্রেতাকে খুঁজুন"), icon: "user", href: personLink(x.customer) }, (x.worker.phone || x.worker.sample) && { text: t("Find the worker", "মিস্ত্রিকে খুঁজুন"), icon: "jobs", href: personLink(x.worker) },
          { text: t("See everything", "সব দেখুন"), icon: "eye", onPick: () => tools.open() },
        ]} />
      </div>
    </>
  );
}
function Between({ x }: { x: Contact }) {
  const w = useWords(), { t, num } = w;
  const { data, trouble } = useAsk<{ jobs: AdminJob[] }>(`contacts/${x.id}`);
  const one = (side: "customer" | "worker") => { const p = x[side]; return p.phone ? <Link href={personLink(p)}>{p.name}, <span className="whole">{w.phone(p.phone)}</span></Link> : side === "worker" && x.worker.sample ? <Link href={personLink(p)}>{p.name} ({t("sample", "নমুনা")})</Link> : nameOf(x, side, w); };
  return (
    <>
      <h2>{t("In touch", "দুজনের যোগাযোগ")}</h2><Tie x={x} />
      <Facts rows={[
        [t("Customer", "ক্রেতা"), one("customer")], [t("Worker", "মিস্ত্রি"), one("worker")], [t("First contact", "প্রথম যোগাযোগ"), w.when(x.first)], [t("Last contact", "শেষ যোগাযোগ"), w.when(x.last)],
        [t("Phone numbers", "ফোন নম্বর"), reached(x, t)], [t("Voice messages", "মুখের কথা"), x.voices > 0 && t(`${num(x.voices)}, sound hidden`, `${num(x.voices)}টা, আওয়াজ গোপন`)],
      ]} />
      <h3>{t("Jobs between them", "দুজনের মধ্যে যত কাজ")}</h3>
      <Warn>{trouble}</Warn>
      {data ? <ul className="briefs">{data.jobs.map((j) => <li key={j.id}>{jobFace(j.trade)}<div><Link href={`/admin/jobs?q=${j.id}`}>{w.trade(j.trade)}</Link><p>{w.when(j.createdAt)}, {w.area(j.area)}</p></div><JobMark status={j.status} stopped={j.stopped} /></li>)}</ul> : !trouble && <p role="status">{t("Loading…", "খুঁজছি…")}</p>}
      <p className="shy"><Sign name="lock" size={16} /><span>{t("What they say in voice messages stays between them. Phone calls happen outside the site, so they are not listed.", "মুখের কথায় কী বলেছেন, তা শুধু তাঁদের মধ্যেই থাকে। ফোনে কথা সাইটের বাইরে হয়, তাই এখানে নেই।")}</span></p>
    </>
  );
}
/** People do not write to each other here. They are in touch through a booking, so this lists every customer with every worker they booked. */
export function Contacts() {
  const { t, num, many } = useWords();
  return <List<Contact> name="contacts" title={t("Who is in touch with whom", "কে কার সাথে যোগাযোগ করছেন")} about={t("Every customer and the workers they booked. What they say to each other stays hidden.", "কোন ক্রেতা কোন মিস্ত্রিকে ডেকেছেন, সব এখানে। তাঁদের নিজেদের কথা গোপন থাকে।")}
    count={({ total }) => t(many(total, "pair", "pairs"), `${num(total)} জোড়া`)} hint={t("Name or number of either one", "দুজনের যে কারও নাম বা নম্বর")} label={(x) => `${x.customer.name}, ${x.worker.name}`}
    shows={[["", t("Everyone", "সবাই")], ["now", t("Job under way now", "এখন কাজ চলছে")], ["waiting", t("Waiting for an answer", "উত্তরের অপেক্ষায়")], ["shared", t("Have each other’s number", "একে অন্যের নম্বর পেয়েছেন")], ["sample", t("With a sample worker", "নমুনা মিস্ত্রির সাথে")]]}
    row={(x, tools) => <Row x={x} tools={tools} />} detail={(x) => <Between x={x} />} />;
}
