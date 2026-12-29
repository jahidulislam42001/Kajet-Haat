"use client";
import type { AdminJob, AdminPerson, Contact, Someone } from "@/lib/admin-types";
import type { Words } from "@/lib/admin-words";
import { useWords } from "@/lib/admin";
import { tradeById } from "@/lib/trades";
import type { JobStatus } from "@/lib/types";
import { Portrait } from "../Portrait";
import { Thing } from "../Thing";
import { Initial, Mark } from "./Bits";
import { Sign } from "./Sign";

/** How a number is typed, for links to a search. */
export const typed = (phone: string) => phone.replace("+88", "");
export const personLink = (x: { id: string; phone: string | null }) => `/admin/people?q=${x.phone ? typed(x.phone) : x.id}`;

/** A worker's photo or drawn figure, or the first letter of a customer's name. */
export const face = (p: AdminPerson) => (p.worker ? <Portrait look={p.worker.look} photo={p.worker.photo} className="face" /> : <Initial name={p.name} />);
export const jobFace = (trade: AdminJob["trade"]) => <span className="face" style={{ background: tradeById(trade)?.color }}><Thing id={trade} /></span>;
export const work = (p: AdminPerson, w: Words) => (p.worker ? p.worker.trades.map(w.trade).join(", ") : w.t("Customer", "ক্রেতা"));

export function PersonMarks({ p }: { p: AdminPerson }) {
  const { t } = useWords();
  if (p.sample) return <><Mark tone="demo">{t("Sample", "নমুনা")}</Mark>{p.sample.hidden && <Mark>{t("Hidden", "লুকানো")}</Mark>}</>;
  return p.banned ? <Mark tone="bad">{t("Banned", "আটকানো")}</Mark> : p.checked ? null : <Mark tone="wait">{t("Number not checked", "নম্বর যাচাই হয়নি")}</Mark>;
}

const TONE = { open: "wait", accepted: "live", done: "good", cancelled: "off", missed: "bad" } as const;
export const toneOf = (s: JobStatus) => TONE[s];
/** A job's state, the same words and colour everywhere. */
export function JobMark({ status, stopped }: { status: JobStatus; stopped: string | null }) {
  const { t, status: say } = useWords();
  return stopped ? <Mark tone="bad">{t("Stopped by an admin", "অ্যাডমিন বন্ধ করেছেন")}</Mark> : <Mark tone={TONE[status]}>{say(status)}</Mark>;
}

export const nameOf = (x: Contact, side: "customer" | "worker", { t }: Words) => x[side].name || (side === "customer" ? t("Deleted customer", "মুছে ফেলা ক্রেতা") : t("Deleted worker", "মুছে ফেলা মিস্ত্রি"));
function End({ x, side }: { x: Contact; side: "customer" | "worker" }) {
  const w = useWords(), { t } = w, who: Someone = x[side], sample = side === "worker" && x.worker.sample;
  return (
    <span className="tie-end">
      {who.look !== null || who.photo ? <Portrait look={who.look ?? 0} photo={who.photo} className="face" /> : <Initial name={who.name || "?"} />}
      <span><b>{nameOf(x, side, w)}</b><small>{who.phone ? <span className="whole">{w.phone(who.phone)}</span> : sample ? t("Sample worker", "নমুনা মিস্ত্রি") : t("Account deleted", "অ্যাকাউন্ট নেই")}</small>{who.banned && <Mark tone="bad">{t("Banned", "আটকানো")}</Mark>}</span>
    </span>
  );
}
/** A customer and a worker, joined by a stitch. It is broken while the worker was only asked, and whole once they have each other's number. */
export function Tie({ x }: { x: Contact }) {
  const { t, trade } = useWords();
  return (
    <span className="tie" data-on={x.numbers || undefined}>
      <End x={x} side="customer" /><span className="tie-thread" title={trade(x.trade)}>{jobFace(x.trade)}<span className="sr">{t(` booked for ${trade(x.trade)}: `, ` ডেকেছেন, ${trade(x.trade)}: `)}</span></span><End x={x} side="worker" />
    </span>
  );
}
