"use client";
import type { AdminJob, AdminPerson } from "@/lib/admin-types";
import type { Words } from "@/lib/admin-words";
import { useWords } from "@/lib/admin";
import { tradeById } from "@/lib/trades";
import { Portrait } from "../Portrait";
import { Thing } from "../Thing";
import { Initial, Mark } from "./Bits";

/** How a number is typed, for links to a search. */
export const typed = (phone: string) => phone.replace("+88", "");
export const face = (p: AdminPerson) => (p.worker ? <Portrait look={p.worker.look} photo={p.worker.photo} className="entry-face" /> : <Initial name={p.name} />);
export const work = (p: AdminPerson, w: Words) => (p.worker ? p.worker.trades.map(w.trade).join(", ") : w.t("Customer", "ক্রেতা"));

export function PersonLine({ p }: { p: AdminPerson }) {
  const w = useWords(), { t } = w;
  return (
    <>
      {face(p)}
      <span className="entry-words">
        <b>{p.name}</b>
        <span>{!p.sample && <><span className="whole">{w.phone(p.phone)}</span>, </>}{w.area(p.area)}</span>
        <span>{work(p, w)}</span>
      </span>
      {p.sample ? <span className="marks"><Mark tone="demo">{t("Sample", "নমুনা")}</Mark>{p.sample.hidden && <Mark>{t("Hidden", "লুকানো")}</Mark>}</span> : p.banned ? <Mark tone="bad">{t("Banned", "আটকানো")}</Mark> : !p.checked && <Mark tone="wait">{t("Number not checked", "নম্বর যাচাই হয়নি")}</Mark>}
    </>
  );
}

export const TONE = { open: "wait", accepted: "live", done: "good", cancelled: "off", missed: "bad" } as const;
/** A job's state, the same words and colour in the list and on its own sheet. */
export function JobMark({ j }: { j: AdminJob }) {
  const { t, status } = useWords();
  return j.stopped ? <Mark tone="bad">{t("Stopped by an admin", "অ্যাডমিন বন্ধ করেছেন")}</Mark> : <Mark tone={TONE[j.status]}>{status(j.status)}</Mark>;
}
export function JobLine({ j }: { j: AdminJob }) {
  const { t, trade, area, when, mood } = useWords();
  return (
    <>
      <span className="entry-face" style={{ background: tradeById(j.trade)?.color }}><Thing id={j.trade} /></span>
      <span className="entry-words">
        <b>{j.customer?.name ?? t("Deleted customer", "মুছে ফেলা ক্রেতা")}</b>
        <span>{trade(j.trade)}, {area(j.area)}</span>
        <span>{when(j.createdAt)}</span>
      </span>
      <span className="marks"><JobMark j={j} />{j.worker?.sample && <Mark tone="demo">{t("Sample worker", "নমুনা মিস্ত্রি")}</Mark>}{j.mood === 1 && <Mark tone="bad">{mood(1)}</Mark>}</span>
    </>
  );
}
