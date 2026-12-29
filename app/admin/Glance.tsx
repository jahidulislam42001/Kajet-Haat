"use client";
import Link from "next/link";
import type { Overview } from "@/lib/admin-types";
import { useAsk, useDoor, useWords } from "@/lib/admin";
import { Broken, Did, type Tone } from "@/components/admin/Bits";
import { JobLine, PersonLine, TONE, typed } from "@/components/admin/Lines";
import { Icon } from "@/components/Icons";
import type { JobStatus } from "@/lib/types";

/** All jobs as one bar, in the colours the statuses have everywhere. */
function Share({ o }: { o: Overview }) {
  const { t, num, status } = useWords();
  const parts: [JobStatus, number][] = [["done", o.done], ["accepted", o.going], ["open", o.waiting], ["missed", o.missed], ["cancelled", o.cancelled]];
  const all = parts.reduce((sum, [, n]) => sum + n, 0);
  return (
    <section className="box"><div className="line"><h2>{t("Jobs by status", "কোন কাজ কী অবস্থায়")}</h2></div>
      {all ? (
        <>
          <div className="share" aria-hidden="true">{parts.map(([s, n]) => n > 0 && <i key={s} data-tone={TONE[s]} style={{ flexGrow: n }} title={`${status(s)}: ${num(n)} (${num(Math.round((n / all) * 100))}%)`} />)}</div>
          <dl className="share-key">{parts.map(([s, n]) => <div key={s} data-tone={TONE[s]}><dt>{status(s)}</dt><dd>{num(n)}</dd></div>)}</dl>
        </>
      ) : <p className="none">{t("No jobs yet.", "এখনো কোনো কাজ নেই।")}</p>}
      <p className="soft">{t("Jobs with sample workers are not counted here.", "নমুনা মিস্ত্রির কাজ এখানে ধরা হয়নি।")}</p>
    </section>
  );
}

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
  const look: [string, number, string, Tone][] = o ? [
    [t("Unhappy customers", "ক্রেতা অখুশি হয়েছেন"), o.look.unhappy, "/admin/jobs?show=unhappy", "bad"], [t("Nobody came, this week", "এই সপ্তাহে কেউ আসেননি"), o.look.missed, "/admin/jobs?show=missed", "bad"],
    [t("Banned people", "আটকানো মানুষ"), o.look.banned, "/admin/people?show=banned", "bad"], [t("Waiting for an answer", "উত্তরের অপেক্ষায় আছে"), o.waiting, "/admin/jobs?show=waiting", "wait"],
    [t("Number not checked", "নম্বর যাচাই হয়নি"), o.look.unchecked, "/admin/people?show=unchecked", "wait"], [t("Jobs under way", "এখন কাজ চলছে"), o.going, "/admin/jobs?show=going", "live"],
    [t("Booked a sample worker because no real one was free, this week", "আসল মিস্ত্রি না পেয়ে নমুনাকে ডেকেছেন, এই সপ্তাহে"), o.look.sample, "/admin/jobs?show=sample", "demo"],
  ] : [];
  const some = look.filter(([, n]) => n > 0), none = look.filter(([, n]) => !n);
  return (
    <section className="page desk">
      <h1>{t("Overview", "এক নজরে")}</h1>
      {me && !me.role && <p className="hint">{t("Add your photo and role so other admins know who you are.", "আপনার ছবি আর দায়িত্ব দিন, যাতে অন্য অ্যাডমিনরা আপনাকে চেনেন।")} <Link href="/admin/me">{t("Set up your profile", "প্রোফাইল সাজান")}</Link></p>}
      <dl className="box figs" aria-busy={!o}>{sums.map(([k, v, more, also]) => <div key={k}><dt>{k}</dt><dd>{v}</dd><dd>{more}</dd>{also && <dd>{also}</dd>}</div>)}</dl>
      {o && (
        <div className="halves">
          <div className="half">
            <section className="box"><div className="line"><h2>{t("Needs attention", "দেখা দরকার")}</h2></div>
              {some.length > 0 && <ul className="looks-at">{some.map(([text, n, href, tone]) => <li key={text} data-tone={tone}><Link href={href}><b>{num(n)}</b><span>{text}</span><Icon name="back" size={20} /></Link></li>)}</ul>}
              {none.length > 0 && <p className="soft">{t("None right now:", "এখন একটাও নেই:")} {none.map(([text]) => text).join("; ")}{t(".", "।")}</p>}
            </section>
            <section className="box"><div className="line"><h2>{t("New jobs", "নতুন কাজ")}</h2><Link className="textlink" href="/admin/jobs">{t("See all", "সব দেখুন")}</Link></div>
              {o.newest.jobs.length ? <ul className="ledger">{o.newest.jobs.map((j) => <li key={j.id}><Link className="entry" href={`/admin/jobs?q=${j.id}`}><JobLine j={j} /></Link></li>)}</ul> : <p className="none">{t("Nobody has booked a worker yet.", "এখনো কেউ কাউকে ডাকেননি।")}</p>}
            </section>
          </div>
          <div className="half">
            <Share o={o} />
            <section className="box"><div className="line"><h2>{t("New people", "নতুন মানুষ")}</h2><Link className="textlink" href="/admin/people">{t("See all", "সব দেখুন")}</Link></div>
              {o.newest.people.length ? <ul className="ledger">{o.newest.people.map((p) => <li key={p.id}><Link className="entry" href={`/admin/people?q=${typed(p.phone)}`}><PersonLine p={p} /></Link></li>)}</ul> : <p className="none">{t("Nobody has joined yet.", "এখনো কেউ নাম লেখাননি।")}</p>}
            </section>
            <section className="box"><div className="line"><h2>{t("What admins did", "অ্যাডমিনরা যা করেছেন")}</h2>{o.newest.log.length > 0 && <Link className="textlink" href="/admin/log">{t("See all", "সব দেখুন")}</Link>}</div>
              {o.newest.log.length ? <ul className="dids">{o.newest.log.map((l) => <Did key={l.id} l={l} />)}</ul> : <p className="none">{t("Nobody has done anything yet. When someone is banned or something is deleted, it will be written here.", "এখনো কেউ কিছু করেননি। কাউকে আটকালে বা কিছু মুছলে এখানে লেখা থাকবে।")}</p>}
            </section>
          </div>
        </div>
      )}
    </section>
  );
}
