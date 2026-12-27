/** Every kind of work on the platform. Add a trade here and it appears everywhere. */
export type TradeId =
  | "plumber" | "electrician" | "painter" | "carpenter" | "mason" | "ac"
  | "cleaner" | "van" | "loader" | "appliance" | "welder" | "mechanic";

export type Trade = {
  id: TradeId;
  /** The worker, e.g. "plumber" */
  bn: string;
  en: string;
  /** What is wrong, in the customer's words. Shown on the house. */
  problemBn: string;
  problemEn: string;
  /** Panel colour. The same colour follows the trade through every screen. */
  color: string;
  /** Usual price for a visit in taka. Used as the starting point when a worker sets a price. */
  fee: number;
  /** Words people say or type when they need this work: Bangla, English and Banglish. */
  words: string[];
};

export const TRADES: Trade[] = [
  { id: "plumber", bn: "পানির মিস্ত্রি", en: "Plumber", problemBn: "পানি পড়ছে", problemEn: "Water leak", color: "#4CC3E6", fee: 300,
    words: ["পানি", "কল", "পাইপ", "লিক", "বেসিন", "ট্যাংক", "টয়লেট", "প্লাম্বার", "স্যানিটারি", "বাথরুম", "water", "leak", "tap", "pipe", "plumb", "toilet", "basin", "sink", "pani", "kol", "tank"] },
  { id: "electrician", bn: "ইলেকট্রিক মিস্ত্রি", en: "Electrician", problemBn: "লাইট জ্বলে না", problemEn: "Light not working", color: "#8E7BEF", fee: 300,
    words: ["লাইট", "বাতি", "কারেন্ট", "বিদ্যুৎ", "সুইচ", "ফ্যান", "পাখা", "তার", "সকেট", "ইলেকট্রিক", "ইলেক্ট্রিক", "light", "bulb", "current", "switch", "fan", "wire", "wiring", "socket", "electric", "batti"] },
  { id: "painter", bn: "রং মিস্ত্রি", en: "Painter", problemBn: "রং উঠে গেছে", problemEn: "Paint peeling", color: "#FF8FB1", fee: 500,
    words: ["রং", "রঙ", "পেইন্ট", "দেয়াল", "দেওয়াল", "ডিস্টেম্পার", "paint", "wall", "colour", "color", "rong"] },
  { id: "carpenter", bn: "কাঠ মিস্ত্রি", en: "Carpenter", problemBn: "চেয়ার ভাঙা", problemEn: "Broken chair", color: "#F7A145", fee: 400,
    words: ["কাঠ", "চেয়ার", "টেবিল", "দরজা", "জানালা", "আলমারি", "খাট", "ফার্নিচার", "কাঠমিস্ত্রি", "wood", "chair", "table", "door", "window", "furniture", "bed", "carpent", "kath"] },
  { id: "mason", bn: "রাজমিস্ত্রি", en: "Mason", problemBn: "দেয়ালে ফাটল", problemEn: "Cracked wall", color: "#F0826B", fee: 600,
    words: ["ইট", "সিমেন্ট", "ফাটল", "ফাটা", "রাজমিস্ত্রি", "টাইলস", "প্লাস্টার", "ঢালাই", "ছাদ", "brick", "cement", "crack", "mason", "tile", "plaster", "roof", "raj"] },
  { id: "ac", bn: "এসি মিস্ত্রি", en: "AC repair", problemBn: "এসি ঠান্ডা হয় না", problemEn: "AC not cooling", color: "#7FD0F5", fee: 500,
    words: ["এসি", "এ সি", "ঠান্ডা", "ঠাণ্ডা", "গ্যাস ভরা", "এয়ার কন্ডিশন", "ac", "a/c", "aircon", "air condition", "cooling", "cool"] },
  { id: "cleaner", bn: "পরিষ্কার কর্মী", en: "Cleaner", problemBn: "ঘর নোংরা", problemEn: "Dirty room", color: "#5ED29C", fee: 400,
    words: ["পরিষ্কার", "নোংরা", "ময়লা", "ধোয়া", "ঝাড়ু", "মোছা", "ক্লিন", "clean", "dirty", "wash", "sweep", "mop", "porishkar", "moyla"] },
  { id: "van", bn: "ভ্যান চালক", en: "Van driver", problemBn: "মাল নিতে হবে", problemEn: "Move goods", color: "#8BD450", fee: 200,
    words: ["ভ্যান", "মাল", "গাড়ি ভাড়া", "পিকআপ", "ড্রাইভার", "চালক", "van", "pickup", "driver", "goods", "transport", "mal"] },
  { id: "loader", bn: "মাল টানার লোক", en: "Mover", problemBn: "বাসা বদল", problemEn: "Moving house", color: "#C79BEE", fee: 500,
    words: ["বাসা বদল", "বাসা পাল্টা", "বদল", "তোলা", "নামানো", "কুলি", "শিফটিং", "move", "moving", "shift", "lift", "load", "carry", "basa bodol"] },
  { id: "appliance", bn: "ফ্রিজ-টিভি মিস্ত্রি", en: "Fridge and TV repair", problemBn: "ফ্রিজ নষ্ট", problemEn: "Fridge broken", color: "#7FA6F2", fee: 400,
    words: ["ফ্রিজ", "টিভি", "ওয়াশিং", "মেশিন", "ওভেন", "চুলা", "fridge", "refrigerator", "tv", "television", "washing", "oven", "microwave", "stove", "freezer"] },
  { id: "welder", bn: "ঝালাই মিস্ত্রি", en: "Welder", problemBn: "গ্রিল ভাঙা", problemEn: "Broken gate or grill", color: "#FFB347", fee: 500,
    words: ["ঝালাই", "গ্রিল", "গেট", "লোহা", "ওয়েল্ডিং", "weld", "grill", "gate", "iron", "steel", "metal", "jhalai"] },
  { id: "mechanic", bn: "গাড়ির মিস্ত্রি", en: "Mechanic", problemBn: "গাড়ি নষ্ট", problemEn: "Vehicle broken", color: "#F58A8A", fee: 400,
    words: ["গাড়ি নষ্ট", "গাড়ি", "মোটরসাইকেল", "বাইক", "রিকশা", "চাকা", "টায়ার", "পাংচার", "ইঞ্জিন", "car", "bike", "motorcycle", "motorbike", "tyre", "tire", "puncture", "engine", "mechanic", "rickshaw", "gari"] },
];

export const tradeById = (id: string): Trade | undefined => TRADES.find((t) => t.id === id);
export const isTrade = (id: string): id is TradeId => TRADES.some((t) => t.id === id);

/** Work out which trades a spoken or typed sentence is about, best match first. */
export function matchTrades(text: string): TradeId[] {
  const said = ` ${text.toLowerCase().normalize("NFC").replace(/[।,.?!]/g, " ").replace(/\s+/g, " ")} `;
  return TRADES.map((t) => {
    let score = 0;
    for (const raw of [...t.words, t.bn, t.en.toLowerCase(), t.problemBn, t.problemEn.toLowerCase()]) {
      const word = raw.normalize("NFC");
      // Short Latin words ("ac", "tv") must stand alone, or "place" would match "ac".
      const hit = /^[a-z/]{1,3}$/.test(word) ? said.includes(` ${word} `) : said.includes(` ${word}`);
      if (hit) score += word.length;
    }
    return { id: t.id, score };
  })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((m) => m.id);
}
