import { TRADES, type TradeId } from "./trades.ts";
import { AREAS } from "./areas.ts";

/**
 * Sample workers, so the site looks alive before real people join. They are always the same people.
 * The server shows them only where no real worker is free (server/work.ts).
 */
export type SampleWorker = {
  id: string; name: string; trade: TradeId; area: string;
  /** Taka for coming to look at the job. */
  fee: number;
  /** How many customers were happy, and how many jobs were done. */
  happy: number; jobs: number;
  /** Chooses the drawn face. 1000 and above are women. */
  look: number;
};

const MEN = ["রহিম", "করিম", "জসিম", "সালাম", "কামাল", "জামাল", "হাসান", "রফিক", "শফিক", "মানিক", "রতন", "সুমন", "আলম", "বাবুল", "দুলাল", "মিলন", "সোহেল", "রাসেল", "নাসির", "ফারুক", "আনিস", "মজিদ", "শাহিন", "লিটন", "বিপুল", "তপন", "সুজন", "হারুন", "ইদ্রিস", "মতিন"];
const MEN_LAST = ["মিয়া", "শেখ", "হোসেন", "আলী", "উদ্দিন", "মোল্লা", "সরদার", "হাওলাদার", "দাস", "খান"];
const WOMEN = ["রাবেয়া", "সালমা", "মর্জিনা", "শেফালী", "আসমা", "নাসিমা", "পারুল", "জোছনা", "রোকেয়া", "হাসিনা"];
const WOMEN_LAST = ["বেগম", "খাতুন", "আক্তার", "রানী"];

function people(): SampleWorker[] {
  let s = 20261;
  const rnd = (n: number) => (s = (s * 48271) % 2147483647) % n;
  const pick = <T,>(list: T[]) => list[rnd(list.length)];
  const out: SampleWorker[] = [];
  // The first twelve trades were made together. Each later trade is made after them, so adding one
  // never changes a sample worker that somebody has already called.
  const rounds = [TRADES.slice(0, 12), ...TRADES.slice(12).map((t) => [t])];
  for (const trades of rounds) for (const area of AREAS) for (const trade of trades) {
    const count = 4 + rnd(3);
    const used = new Set<string>();
    for (let i = 0; i < count; i++) {
      const woman = trade.id === "cleaner" ? i % 3 !== 1 : trade.id === "painter" && i === 2;
      let name = "";
      do name = woman ? `${pick(WOMEN)} ${pick(WOMEN_LAST)}` : `${pick(MEN)} ${pick(MEN_LAST)}`; while (used.has(name));
      used.add(name);
      const jobs = 9 + rnd(150);
      out.push({
        id: `${area.id}-${trade.id}-${i}`, name, trade: trade.id, area: area.id,
        fee: Math.max(100, trade.fee + (rnd(5) - 2) * 50), jobs,
        happy: Math.round((jobs * (74 + rnd(24))) / 100), look: (woman ? 1000 : 0) + rnd(1000),
      });
    }
  }
  return out;
}

export const WORKERS = people();
export const workerById = (id: string | null | undefined) => WORKERS.find((w) => w.id === id);

/** Workers for one kind of work in one area. The ones who made most people happy come first. */
export const findWorkers = (trade: TradeId, area: string) =>
  WORKERS.filter((w) => w.trade === trade && w.area === area).sort((a, b) => b.happy - a.happy);
