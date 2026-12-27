import { toBnDigits } from "./phone.ts";
import type { Day } from "./store.ts";

export const DAY: Record<Day, string> = { now: "এখনই", today: "আজকে", tomorrow: "কালকে" };
/** 1250 -> ১,২৫০ */
export const bn = (n: number) => toBnDigits(n.toLocaleString("en-IN"));
export const taka = (n: number) => `${bn(n)} টাকা`;
export const firstName = (name: string) => name.split(" ")[0];

/** "Jamal's", "Salma's": Bangla adds র after a vowel and ের after a consonant. */
export const of = (name: string) => name + (/[\u0985-\u0994\u09BE-\u09CC]$/.test(name) ? "র" : "ের");
