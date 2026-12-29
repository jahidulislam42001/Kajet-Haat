import { test } from "node:test";
import assert from "node:assert/strict";
import { matchTrades, TRADES } from "../lib/trades.ts";
import { AREAS, nearestArea } from "../lib/areas.ts";
import { normalizePhone, showPhone, toBnDigits } from "../lib/phone.ts";
import { findWorkers, workerById, WORKERS } from "../lib/people.ts";
import { tooEasy } from "../lib/pin.ts";
import { bn, of, taka } from "../lib/words.ts";

test("a spoken sentence finds the right work", () => {
  const cases: [string, string][] = [
    ["কল থেকে পানি পড়ছে", "plumber"], ["লাইট জ্বলে না", "electrician"], ["ফ্যান ঘোরে না", "electrician"],
    ["এসি ঠান্ডা হয় না", "ac"], ["দেয়ালে রং করব", "painter"], ["চেয়ার ভেঙে গেছে", "carpenter"],
    ["দেয়ালে ফাটল", "mason"], ["ফ্রিজ নষ্ট", "appliance"], ["বাসা বদল করব", "loader"],
    ["গাড়ি নষ্ট হয়ে গেছে", "mechanic"], ["ঘর পরিষ্কার করতে হবে", "cleaner"], ["গ্রিল ঝালাই", "welder"],
    ["my tap is leaking water", "plumber"], ["AC not cooling", "ac"], ["pani porche", "plumber"], ["ভ্যান লাগবে", "van"],
    ["চুল কাটতে হবে", "barber"], ["বাচ্চার চুল কাটব", "barber"], ["দাড়ি কামাতে হবে", "barber"], ["haircut at home", "barber"],
    ["জুতা ছিঁড়ে গেছে", "cobbler"], ["স্যান্ডেল সেলাই", "cobbler"], ["ছাতা ভেঙে গেছে", "cobbler"], ["my shoe is torn", "cobbler"],
    ["চাবি হারিয়ে গেছে", "locksmith"], ["দরজার তালা খুলছে না", "locksmith"], ["দরজার লক নষ্ট", "locksmith"], ["আলমারির চাবি হারিয়ে গেছে", "locksmith"],
    ["গাড়ির চাবি হারিয়ে গেছে", "locksmith"], ["door lock is stuck", "locksmith"], ["chabi harai gese", "locksmith"], ["দরজা ভেঙে গেছে", "carpenter"],
  ];
  for (const [said, want] of cases) assert.equal(matchTrades(said)[0], want, said);
});
test("a stove is not hair, and a chair is not hair", () => {
  assert.deepEqual(matchTrades("চুলা নষ্ট"), ["appliance"]);
  assert.deepEqual(matchTrades("broken chair"), ["carpenter"]);
  assert.deepEqual(matchTrades("জুতার তলা খুলে গেছে"), ["cobbler"], "a sole is not a lock");
});
test("words that mean nothing here find nothing", () => {
  assert.deepEqual(matchTrades("place"), []);
  assert.deepEqual(matchTrades(""), []);
  assert.deepEqual(matchTrades("হ্যালো"), []);
});
test("PINs that anybody would guess first are refused", () => {
  for (const p of ["0000", "7777", "1234", "6789", "7890", "4321", "3210"]) assert.ok(tooEasy(p), p);
  for (const p of ["2580", "1971", "4096", "1122"]) assert.ok(!tooEasy(p), p);
});
test("Bangladeshi mobile numbers are understood however they are typed", () => {
  for (const p of ["01712345678", "০১৭১২৩৪৫৬৭৮", "+880 1712-345678", "8801712345678", "1712345678"])
    assert.equal(normalizePhone(p), "+8801712345678", p);
  for (const p of ["", "0171234567", "01212345678", "017123456789", "abc"]) assert.equal(normalizePhone(p), null, p);
  assert.equal(showPhone("+8801712345678"), "01712-345678");
});
test("numbers are shown in Bangla", () => {
  assert.equal(toBnDigits("2026"), "২০২৬");
  assert.equal(bn(125000), "১,২৫,০০০");
  assert.equal(taka(300), "৩০০ টাকা");
});
test("the nearest area is found, and far away finds none", () => {
  assert.equal(nearestArea(23.747, 90.375)?.id, "dhanmondi");
  assert.equal(nearestArea(22.3569, 91.7832), null);
});
test("every area has at least four workers for every trade, happiest first", () => {
  for (const a of AREAS) for (const t of TRADES) {
    const list = findWorkers(t.id, a.id);
    assert.ok(list.length >= 4, `${a.id} ${t.id}`);
    assert.ok(list.every((w, i) => i === 0 || list[i - 1].happy >= w.happy));
    assert.equal(new Set(list.map((w) => w.name)).size, list.length);
  }
  assert.ok(WORKERS.every((w) => w.happy <= w.jobs && w.fee >= 100));
});

test("adding a trade leaves the older sample workers as they were", () => {
  const w = workerById("jatrabari-mechanic-3")!;
  assert.deepEqual([w.name, w.fee, w.look], ["বাবুল দাস", 400, 730]);
});

test("a name takes the right ending in Bangla", () => {
  assert.equal(of("জামাল"), "জামালের");
  assert.equal(of("সালমা"), "সালমার");
  assert.equal(of("রিনি"), "রিনির");
});
