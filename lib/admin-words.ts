/**
 * The admin's side speaks English and Bangla. Every text there is written once in both: t("People", "মানুষ").
 * The public side is in Bangla only. Used by the screens (lib/admin.ts) and by the server (server/lang.ts).
 */
import { areaById } from "./areas.ts";
import { BRAND } from "./brand.ts";
import { showPhone, toBnDigits } from "./phone.ts";
import { tradeById } from "./trades.ts";
import type { Day, JobStatus } from "./types.ts";
import * as bangla from "./words.ts";

export type Lang = "en" | "bn";
/** English, unless Bangla was chosen. */
export const langOf = (said: string | null | undefined): Lang => (said?.startsWith("bn") ? "bn" : "en");

type Both = readonly [en: string, bn: string];
/** Ready-made reasons. The other person is told the reason, and their side is in Bangla, so the Bangla one is what gets saved. */
export const BAN_REASONS: Both[] = [
  ["Took money but did not do the job", "টাকা নিয়ে কাজ করেননি"], ["Behaved badly", "খারাপ ব্যবহার করেছেন"], ["Fake name or number", "নাম বা নম্বর ভুয়া"],
  ["Accused of theft or fraud", "চুরি বা প্রতারণার অভিযোগ"], ["Keeps booking and cancelling", "বারবার ডেকে বাতিল করেন"],
];
export const STOP_REASONS: Both[] = [["Fake booking", "ভুয়া ডাক"], ["Abusive words", "খারাপ কথা লেখা"], ["Wrong address", "ঠিকানা ঠিক নেই"], ["For safety", "নিরাপত্তার জন্য"]];
const REASONS = [...BAN_REASONS, ...STOP_REASONS];

const STATUS: Record<JobStatus, string> = { open: "Waiting for an answer", accepted: "Under way", done: "Finished", cancelled: "Cancelled", missed: "Nobody came" };
const DAY: Record<Day, string> = { now: "Right now", today: "Today", tomorrow: "Tomorrow" };
const MOOD: Record<1 | 2 | 3, Both> = { 3: ["Happy", "খুশি"], 2: ["Okay", "মোটামুটি"], 1: ["Unhappy", "অখুশি"] };
const SHELF: Record<string, Both> = {
  people: ["People", "মানুষ"], jobs: ["Jobs", "কাজ"], files: ["Photos and voice", "ছবি আর কথা"], signins: ["Logged-in phones", "ঢুকে থাকা ফোন"],
  admins: ["Admins", "অ্যাডমিন"], adminins: ["Logged-in admins", "ঢুকে থাকা অ্যাডমিন"], links: ["Emailed links", "ইমেইলের লিংক"],
};
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

function make(lang: Lang) {
  const en = lang === "en";
  const t = (english: string, bangla: string) => (en ? english : bangla);
  const pick = (b: Both | undefined, or = "") => (b ? t(...b) : or);
  const num = en ? (n: number) => n.toLocaleString("en-IN") : bangla.bn;
  return {
    lang, t, num,
    brand: t(BRAND.latin, BRAND.name),
    /** Digits that are not an amount: a code, or the end of a number. */
    digits: (s: string) => (en ? s : toBnDigits(s)),
    /** English needs another word for more than one: 1 person, 2 people. */
    many: (n: number, one: string, more: string) => `${num(n)} ${n === 1 ? one : more}`,
    taka: (n: number) => t(`Tk ${num(n)}`, `${num(n)} টাকা`),
    phone: (p: string) => (en ? showPhone(p) : toBnDigits(showPhone(p))),
    /** The date and time in Bangladesh. */
    when: (at: Date | number) => {
      if (!en) return bangla.when(at);
      const d = new Date(new Date(at).getTime() + 6 * 3_600_000), h = d.getUTCHours();
      return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
    },
    status: (s: JobStatus) => t(STATUS[s], bangla.STATUS[s]),
    day: (d: Day) => t(DAY[d], bangla.DAY[d]),
    mood: (m: 1 | 2 | 3) => pick(MOOD[m]),
    trade: (id: string) => tradeById(id)?.[lang] ?? t("Job", "কাজ"),
    area: (id: string | undefined) => areaById(id)?.[lang],
    /** A job is known by its kind of work and its customer. */
    job: (trade: string, customer: string) => `${tradeById(trade)?.[lang] ?? t("Job", "কাজ")}, ${customer || t("deleted customer", "মুছে ফেলা ক্রেতা")}`,
    shelf: (id: string) => pick(SHELF[id], id),
    /** A ready-made reason is shown in the admin's language, anything else as it was typed. */
    reason: (saved: string) => pick(REASONS.find((r) => r[1] === saved), saved),
  };
}
export const WORDS = { en: make("en"), bn: make("bn") };
export type Words = (typeof WORDS)["en"];
/** What is saved when an admin picks a ready-made reason: always the Bangla one. */
export const reasonToSave = (shown: string) => REASONS.find((r) => r[0] === shown.trim())?.[1] ?? shown.trim();
