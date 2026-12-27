import { TRADES, type TradeId } from "./trades.ts";
import { AREAS } from "./areas.ts";

/**
 * Sample workers and customers, so the site looks alive before real people join.
 * They are always the same people. The back end will replace this file.
 */
export type Worker = {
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

function people(): Worker[] {
  let s = 20261;
  const rnd = (n: number) => (s = (s * 48271) % 2147483647) % n;
  const pick = <T,>(list: T[]) => list[rnd(list.length)];
  const out: Worker[] = [];
  for (const area of AREAS) for (const trade of TRADES) {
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

export type Ask = { trade: TradeId; text: string };
/** What sample customers say on the worker's page. */
export const ASKS: Ask[] = [
  { trade: "plumber", text: "রান্নাঘরের কল থেকে সারাদিন পানি পড়ছে।" },
  { trade: "plumber", text: "বাথরুমের পাইপ ফেটে গেছে।" },
  { trade: "electrician", text: "শোবার ঘরের লাইট জ্বলে না, ফ্যানও বন্ধ।" },
  { trade: "electrician", text: "সুইচে হাত দিলে শক লাগে।" },
  { trade: "painter", text: "একটা ঘরের দেয়াল রং করাতে চাই।" },
  { trade: "painter", text: "বারান্দার গ্রিলে রং করতে হবে।" },
  { trade: "carpenter", text: "খাবার টেবিলের একটা পা ভেঙে গেছে।" },
  { trade: "carpenter", text: "দরজা ঠিকমতো লাগে না।" },
  { trade: "mason", text: "বারান্দার দেয়ালে ফাটল ধরেছে।" },
  { trade: "mason", text: "বাথরুমের পাঁচটা টাইলস বদলাতে হবে।" },
  { trade: "ac", text: "এসি চলে কিন্তু ঘর ঠান্ডা হয় না।" },
  { trade: "ac", text: "এসি থেকে পানি পড়ে।" },
  { trade: "cleaner", text: "পুরো বাসা পরিষ্কার করাতে হবে।" },
  { trade: "cleaner", text: "রান্নাঘর আর দুইটা বাথরুম ধুতে হবে।" },
  { trade: "van", text: "একটা আলমারি আর দুইটা বস্তা নিতে হবে।" },
  { trade: "van", text: "দোকান থেকে চালের বস্তা আনতে হবে।" },
  { trade: "loader", text: "পাঁচ তলা থেকে জিনিস নামাতে হবে।" },
  { trade: "loader", text: "নতুন বাসায় খাট আর ফ্রিজ তুলতে হবে।" },
  { trade: "appliance", text: "ফ্রিজে বরফ জমে না।" },
  { trade: "appliance", text: "ওয়াশিং মেশিন ঘোরে না।" },
  { trade: "welder", text: "গেটের একটা কবজা খুলে গেছে।" },
  { trade: "welder", text: "জানালার গ্রিল ঝালাই করতে হবে।" },
  { trade: "mechanic", text: "মোটরসাইকেল স্টার্ট নেয় না।" },
  { trade: "mechanic", text: "গাড়ির চাকা পাংচার হয়ে গেছে।" },
];
export const CUSTOMERS = [
  { name: "নুসরাত জাহান", address: "বাসা ১২, রোড ৫, ৩ তলা" },
  { name: "ইমরান আহমেদ", address: "বাসা ৪৫, রোড ২, ৬ তলা" },
  { name: "ফারহানা ইসলাম", address: "বাসা ৭, রোড ১১, ২ তলা" },
  { name: "তানভীর হাসান", address: "বাসা ২৩, রোড ৮, ১০ তলা" },
];
