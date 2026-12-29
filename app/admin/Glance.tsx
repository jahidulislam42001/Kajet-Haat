"use client";
import Link from "next/link";
import type { Overview } from "@/lib/admin-types";
import { useAsk, useDoor, useWords } from "@/lib/admin";
import { Broken, Did } from "@/components/admin/Bits";
import { JobLine, PersonLine, typed } from "@/components/admin/Lines";

/** What the week looks like, and what somebody should look at. */
export function Glance() {
  const { t, num, taka } = useWords();
  const me = useDoor().door?.me;
  const { data: o, trouble, reload } = useAsk<Overview>("overview");
  if (trouble) return <Broken text={trouble} retry={reload} />;
  const sums: [string, string, string, React.ReactNode?][] = o ? [
    [t("People", "মানুষ"), num(o.people), o.newPeople ? t(`${num(o.newPeople)} new this week`, `এই সপ্তাহে নতুন ${num(o.newPeople)} জন`) : t("Nobody new this week", "এই সপ্তাহে নতুন কেউ নেই")],
    [t("Workers", "মিস্ত্রি"), num(o.workers), t(`${num(o.workersOn)} working today`, `আজ কাজে আছেন ${num(o.workersOn)} জন`), o.samples > 0 && <Link href="/admin/people?show=sample">{t(`and ${num(o.samples)} samples`, `আর নমুনা ${num(o.samples)} জন`)}</Link>],
    [t("Finished jobs", "শেষ হওয়া কাজ"), num(o.done), o.doneThisWeek ? t(`${num(o.doneThisWeek)} this week`, `এই সপ্তাহে ${num(o.doneThisWeek)}টা`) : t("None this week", "এই সপ্তাহে একটাও না")],
    [t("Paid to workers", "মিস্ত্রিরা পেয়েছেন"), taka(o.money), t("From all finished jobs", "সব শেষ হওয়া কাজ মিলে")],
  ] : [];
  const look: [string, number, string][] = o ? [
    [t("Waiting for an answer", "উত্তরের অপেক্ষায় আছে"), o.waiting, "/admin/jobs?show=waiting"], [t("Jobs under way", "এখন কাজ চলছে"), o.going, "/admin/jobs?show=going"],
    [t("Unhappy customers", "ক্রেতা অখুশি হয়েছেন"), o.look.unhappy, "/admin/jobs?show=unhappy"], [t("Nobody came, this week", "এই সপ্তাহে কেউ আসেননি"), o.look.missed, "/admin/jobs?show=missed"],
    [t("Booked a sample worker because no real one was free, this week", "আসল মিস্ত্রি না পেয়ে নমুনাকে ডেকেছেন, এই সপ্তাহে"), o.look.sample, "/admin/jobs?show=sample"],
    [t("Number not checked", "নম্বর যাচাই হয়নি"), o.look.unchecked, "/admin/people?show=unchecked"], [t("Banned people", "আটকানো মানুষ"), o.look.banned, "/admin/people?show=banned"],
  ] : [];
  return (
    <>
      <section className="cover">
        <div className="cover-in">
          <h1>{t("Overview", "এক নজরে")}</h1>
          {me && !me.role && <p>{t("Add your photo and role so other admins know who you are.", "আপনার ছবি আর দায়িত্ব দিন, যাতে অন্য অ্যাডমিনরা আপনাকে চেনেন।")} <Link href="/admin/me">{t("Set up your profile", "প্রোফাইল সাজান")}</Link></p>}
          <dl className="sums" aria-busy={!o}>{sums.map(([k, v, more, also]) => <div key={k}><dt>{k}</dt><dd>{v}</dd><dd>{more}</dd>{also && <dd>{also}</dd>}</div>)}</dl>
        </div>
      </section>
      {o && (
        <div className="page desk halves">
          <section><div className="line"><h2>{t("Needs attention", "দেখা দরকার")}</h2></div>
            <ul className="looks-at">{look.map(([text, n, href]) => <li key={text}>{n ? <Link href={href}><span>{text}</span><b>{num(n)}</b></Link> : <p><span>{text}</span><b>{t("0", "০")}</b></p>}</li>)}</ul>
          </section>
          <section><div className="line"><h2>{t("What admins did", "অ্যাডমিনরা যা করেছেন")}</h2>{o.newest.log.length > 0 && <Link className="textlink" href="/admin/log">{t("See all", "সব দেখুন")}</Link>}</div>
            {o.newest.log.length ? <ul className="dids">{o.newest.log.map((l) => <Did key={l.id} l={l} />)}</ul> : <p className="none">{t("Nobody has done anything yet. When someone is banned or something is deleted, it will be written here.", "এখনো কেউ কিছু করেননি। কাউকে আটকালে বা কিছু মুছলে এখানে লেখা থাকবে।")}</p>}
          </section>
          <section><div className="line"><h2>{t("New people", "নতুন মানুষ")}</h2><Link className="textlink" href="/admin/people">{t("See all", "সব দেখুন")}</Link></div>
            {o.newest.people.length ? <ul className="ledger">{o.newest.people.map((p) => <li key={p.id}><Link className="entry" href={`/admin/people?q=${typed(p.phone)}`}><PersonLine p={p} /></Link></li>)}</ul> : <p className="none">{t("Nobody has joined yet.", "এখনো কেউ নাম লেখাননি।")}</p>}
          </section>
          <section><div className="line"><h2>{t("New jobs", "নতুন কাজ")}</h2><Link className="textlink" href="/admin/jobs">{t("See all", "সব দেখুন")}</Link></div>
            {o.newest.jobs.length ? <ul className="ledger">{o.newest.jobs.map((j) => <li key={j.id}><Link className="entry" href={`/admin/jobs?q=${j.id}`}><JobLine j={j} /></Link></li>)}</ul> : <p className="none">{t("Nobody has booked a worker yet.", "এখনো কেউ কাউকে ডাকেননি।")}</p>}
          </section>
        </div>
      )}
    </>
  );
}
