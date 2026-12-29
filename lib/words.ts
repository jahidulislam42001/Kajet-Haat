import { toBnDigits } from "./phone.ts";
import type { Day, JobStatus } from "./types.ts";

export const DAY: Record<Day, string> = { now: "এখনই", today: "আজকে", tomorrow: "কালকে" };
export const STATUS: Record<JobStatus, string> = { open: "উত্তরের অপেক্ষায়", accepted: "কাজ চলছে", done: "শেষ", cancelled: "বাতিল", missed: "কেউ আসেননি" };
/** 1250 -> ১,২৫০ */
export const bn = (n: number) => toBnDigits(n.toLocaleString("en-IN"));
export const taka = (n: number) => `${bn(n)} টাকা`;
/** The date and time in Bangladesh: ২৯ ডিসেম্বর ২০২৬, রাত ৮:০৫ */
export function when(at: Date | number) {
  const d = new Date(new Date(at).getTime() + 6 * 3_600_000), h = d.getUTCHours();
  const part = h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
  return toBnDigits(`${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${part} ${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")}`);
}
const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
export const firstName = (name: string) => name.split(" ")[0];

/** "Jamal's", "Salma's": Bangla adds র after a vowel and ের after a consonant. */
export const of = (name: string) => name + (/[\u0985-\u0994\u09BE-\u09CC]$/.test(name) ? "র" : "ের");
