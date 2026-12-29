"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Overview } from "@/lib/admin-types";
import { useAsk, useDoor, useWords } from "@/lib/admin";
import type { JobStatus } from "@/lib/types";
import { Broken, Did, Head, type Tone } from "@/components/admin/Bits";
import { face, jobFace, JobMark, PersonMarks, personLink, Tie, toneOf, work } from "@/components/admin/Lines";
import { Sign } from "@/components/admin/Sign";

function Box({ title, all, children }: { title: string; all?: string; children: React.ReactNode }) {
  const { t } = useWords();
  return <section className="box"><div className="line"><h2>{title}</h2>{all && <Link className="textlink" href={all} aria-label={t(`See all: ${title}`, `সব দেখুন: ${title}`)}>{t("See all", "সব দেখুন")}</Link>}</div>{children}</section>;
}
function Find() {
  const router = useRouter(), { t } = useWords();
  return (
    <form className="find" role="search" onSubmit={(e) => { e.preventDefault(); const q = String(new FormData(e.currentTarget).get("q")).trim(); router.push(`/admin/people${q ? `?${new URLSearchParams({ q })}` : ""}`); }}>
      <Sign name="search" /><input type="search" name="q" maxLength={80} aria-label={t("Find a person by name or number", "নাম বা নম্বর দিয়ে মানুষ খুঁজুন")} placeholder={t("Find a person by name or number", "নাম বা নম্বর দিয়ে মানুষ খুঁজুন")} />
    </form>
  );
}
/** What there is so far, and all jobs as one bar in the colours the statuses have everywhere. */
function Figures({ o }: { o: Overview }) {
  const { t, num, taka, status } = useWords();
  const sums: [string, string, string | false][] = [
    [t("People", "মানুষ"), num(o.people), o.newPeople > 0 && t(`${num(o.newPeople)} new this week`, `এই সপ্তাহে নতুন ${num(o.newPeople)} জন`)], [t("Workers", "মিস্ত্রি"), num(o.workers), t(`${num(o.workersOn)} working today`, `আজ কাজে আছেন ${num(o.workersOn)} জন`)],
    [t("Finished jobs", "শেষ হওয়া কাজ"), num(o.done), o.doneThisWeek > 0 && t(`${num(o.doneThisWeek)} this week`, `এই সপ্তাহে ${num(o.doneThisWeek)}টা`)], [t("Paid to workers", "মিস্ত্রিরা পেয়েছেন"), taka(o.money), false],
  ];
  const parts: [JobStatus, number][] = [["done", o.done], ["accepted", o.going], ["open", o.waiting], ["missed", o.missed], ["cancelled", o.cancelled]], all = parts.reduce((sum, [, n]) => sum + n, 0);
  return (
    <Box title={t("So far", "এ পর্যন্ত")}>
      <dl className="figs">{sums.map(([k, v, more]) => <div key={k}><dt>{k}</dt><dd>{v}</dd>{more && <dd>{more}</dd>}</div>)}</dl>
      <h3>{t("Jobs by status", "কোন কাজ কী অবস্থায়")}</h3>
      {all > 0 && <div className="share" aria-hidden="true">{parts.map(([s, n]) => n > 0 && <i key={s} data-tone={toneOf(s)} style={{ flexGrow: n }} title={`${status(s)}: ${num(n)} (${num(Math.round((n / all) * 100))}%)`} />)}</div>}
      <dl className="share-key">{parts.map(([s, n]) => <div key={s} data-tone={toneOf(s)}><dt>{status(s)}</dt><dd>{num(n)}</dd></div>)}</dl>
      <p className="soft">{t("Jobs with sample workers are not counted here.", "নমুনা মিস্ত্রির কাজ এখানে ধরা হয়নি।")}</p>
    </Box>
  );
}

/** First what somebody should look at, then what is going on. */
export function Glance() {
  const w = useWords(), { t, num } = w;
  const me = useDoor().door?.me;
  const { data: o, trouble, reload } = useAsk<Overview>("overview");
  if (trouble) return <Broken text={trouble} retry={reload} />;
  const look = (o ? [
    [t("Unhappy customers", "ক্রেতা অখুশি হয়েছেন"), o.look.unhappy, "/admin/jobs?show=unhappy", "bad"], [t("Nobody came, this week", "এই সপ্তাহে কেউ আসেননি"), o.look.missed, "/admin/jobs?show=missed", "bad"],
    [t("Banned people", "আটকানো মানুষ"), o.look.banned, "/admin/people?show=banned", "bad"], [t("Waiting for an answer", "উত্তরের অপেক্ষায় আছে"), o.waiting, "/admin/jobs?show=waiting", "wait"],
    [t("Numbers not checked", "নম্বর যাচাই হয়নি"), o.look.unchecked, "/admin/people?show=unchecked", "wait"], [t("Jobs under way", "এখন কাজ চলছে"), o.going, "/admin/jobs?show=going", "live"],
    [t("Booked a sample, this week", "এই সপ্তাহে নমুনাকে ডেকেছেন"), o.look.sample, "/admin/jobs?show=sample", "demo"],
  ] as [string, number, string, Tone][] : []).filter(([, n]) => n > 0);
  return (
    <section className="page desk">
      <Head title={t("Dashboard", "ড্যাশবোর্ড")} about={t("What needs your attention, and who is in touch with whom.", "কোথায় আপনার নজর দরকার, আর কে কার সাথে যোগাযোগ করছেন।")}><Find /></Head>
      {me && !me.role && <p className="hint">{t("Add your photo and role so other admins know who you are.", "আপনার ছবি আর দায়িত্ব দিন, যাতে অন্য অ্যাডমিনরা আপনাকে চেনেন।")} <Link href="/admin/me">{t("Open my profile", "আমার প্রোফাইল খুলুন")}</Link></p>}
      {!o ? <p className="box none" role="status">{t("Loading…", "খুঁজছি…")}</p> : (
        <>
          {look.length ? <ul className="alerts" aria-label={t("Needs attention", "দেখা দরকার")}>{look.map(([text, n, href, tone]) => <li key={text} data-tone={tone}><Link href={href}><b>{num(n)}</b><span>{text}</span></Link></li>)}</ul>
            : <p className="box none">{t("Nothing needs your attention right now.", "এখন আলাদা করে দেখার কিছু নেই।")}</p>}
          <div className="halves">
            <div className="half">
              <Box title={t("Who is in touch with whom", "কে কার সাথে যোগাযোগ করছেন")} all="/admin/contacts">
                {o.newest.contacts.length ? <ul className="ledger">{o.newest.contacts.map((x) => <li key={x.id}><Link className="tie-link" href={`/admin/contacts?q=${x.customer.phone ? x.customer.phone.replace("+88", "") : x.worker.id}`}><Tie x={x} /><JobMark status={x.status} stopped={x.stopped} /></Link></li>)}</ul>
                  : <p className="none">{t("Nobody has booked a worker yet.", "এখনো কেউ কাউকে ডাকেননি।")}</p>}
              </Box>
              <Box title={t("Newest jobs", "নতুন কাজ")} all="/admin/jobs">
                {o.newest.jobs.length ? <ul className="briefs">{o.newest.jobs.map((j) => <li key={j.id}>{jobFace(j.trade)}<div><Link href={`/admin/jobs?q=${j.id}`}>{w.job(j.trade, j.customer?.name ?? "")}</Link><p>{w.area(j.area)}, {w.when(j.createdAt)}</p></div><JobMark status={j.status} stopped={j.stopped} /></li>)}</ul> : <p className="none">{t("Nobody has booked a worker yet.", "এখনো কেউ কাউকে ডাকেননি।")}</p>}
              </Box>
            </div>
            <div className="half">
              <Figures o={o} />
              <Box title={t("Newest people", "নতুন মানুষ")} all="/admin/people">
                {o.newest.people.length ? <ul className="briefs">{o.newest.people.map((p) => <li key={p.id}>{face(p)}<div><Link href={personLink(p)}>{p.name}</Link><p>{work(p, w)}, {w.area(p.area)}</p></div><PersonMarks p={p} /></li>)}</ul> : <p className="none">{t("Nobody has joined yet.", "এখনো কেউ নাম লেখাননি।")}</p>}
              </Box>
              <Box title={t("What admins did", "অ্যাডমিনরা যা করেছেন")} all={o.newest.log.length ? "/admin/log" : undefined}>
                {o.newest.log.length ? <ul className="dids">{o.newest.log.map((l) => <Did key={l.id} l={l} />)}</ul> : <p className="none">{t("Nothing yet. Bans, deletions and other changes will be listed here.", "এখনো কিছু নেই। কাউকে আটকালে বা কিছু মুছলে এখানে লেখা থাকবে।")}</p>}
              </Box>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
