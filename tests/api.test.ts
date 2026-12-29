import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { startMongo } from "../scripts/mongo.mjs";
import { connect, disconnect, File, Job, Limit, Session, User } from "../server/db.ts";
import { handle } from "../server/api.ts";
import { waitsUntil } from "../server/work.ts";
import type { Me, Worker } from "../lib/types.ts";

const JPEG = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]).toString("base64");
const VOICE = "data:audio/webm;codecs=opus;base64," + Buffer.from("some sound").toString("base64");
const PIN = "2580";

let mongo: Awaited<ReturnType<typeof startMongo>>;
before(async () => { mongo = await startMongo(); process.env.MONGODB_URI = mongo.getUri("test"); await connect(); });
beforeEach(async () => { for (const m of [User, Session, Job, File, Limit]) await (m as any).deleteMany({}); delete process.env.SAMPLE_WORKERS; });
after(async () => { await disconnect(); await mongo.stop(); });

/** One phone with its own cookie. */
function phone() {
  let cookie = "";
  const ask = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const r = await handle(new Request(`http://localhost/api/${path}`, { method, headers: { host: "localhost", cookie, ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }));
    const set = r.headers.get("set-cookie"); if (set) cookie = set.split(";")[0];
    const json = r.headers.get("content-type")?.includes("json") ? await r.clone().json() : null;
    return { status: r.status, body: json, raw: r, said: json?.error?.message as string | undefined };
  };
  return { ask, me: async () => (await ask("GET", "me")).body.me as Me };
}
let n = 0;
const number = () => `017${String(10000000 + ++n)}`;
async function person(name: string) {
  const p = phone(), no = number();
  const r = await p.ask("POST", "login", { phone: no, pin: PIN, name });
  assert.equal(r.status, 200, r.said);
  return { ...p, no };
}
const CARD = { trades: ["plumber"], area: "mirpur", fee: 300, photo: null, look: 26 };
async function worker(name: string, more: object = {}) {
  const p = await person(name);
  const r = await p.ask("PUT", "worker", { ...CARD, name, ...more });
  assert.equal(r.status, 200, r.said);
  return { ...p, id: (await User.findOne({ name }).lean())!._id };
}
const JOB = { trade: "plumber", area: "mirpur", address: "বাসা ১২, রোড ৫", day: "now", note: "কল থেকে পানি পড়ে", voice: null, photo: null, askedId: null };
const list = async (q = "trade=plumber&area=mirpur") => (await phone().ask("GET", `workers?${q}`)).body.workers as Worker[];

test("a new number makes an account, and the same number and PIN open it on another phone", async () => {
  const a = phone(), no = number();
  assert.equal((await a.ask("POST", "login/look", { phone: no })).body.known, false);
  assert.equal((await a.ask("POST", "login", { phone: no, pin: PIN })).status, 404, "a new person needs a name");
  assert.equal((await a.ask("POST", "login", { phone: no, pin: "1234", name: "সালমা" })).status, 400, "an easy PIN is refused");
  assert.equal((await a.ask("POST", "login", { phone: no, pin: PIN, name: "সালমা বেগম" })).body.me.name, "সালমা বেগম");
  const b = phone();
  assert.equal((await b.ask("POST", "login/look", { phone: `+88${no}` })).body.known, true);
  assert.equal((await b.ask("POST", "login", { phone: no, pin: "2581" })).status, 401);
  assert.equal((await b.me()), null);
  await b.ask("POST", "login", { phone: no, pin: "২৫৮০" });
  assert.equal((await b.me()).name, "সালমা বেগম");
  await b.ask("DELETE", "login");
  assert.equal(await b.me(), null);
  assert.ok(await a.me(), "the first phone stays signed in");
  const saved = (await User.findOne({}).lean())!;
  assert.ok(!JSON.stringify(saved).includes(PIN), "the PIN itself is not stored");
});

test("five wrong PINs lock the number for a while, even for the right PIN", async () => {
  const p = await person("করিম");
  const thief = phone();
  const tries = await Promise.all(Array.from({ length: 9 }, (_, i) => thief.ask("POST", "login", { phone: p.no, pin: `90${10 + i}` })));
  assert.equal(tries.filter((t) => t.status === 401).length, 5);
  assert.equal(tries.filter((t) => t.status === 429).length, 4);
  assert.equal((await thief.ask("POST", "login", { phone: p.no, pin: PIN })).status, 429);
});

test("signing in at the same moment twice makes one account", async () => {
  const no = number();
  const both = await Promise.all([1, 2].map(() => phone().ask("POST", "login", { phone: no, pin: PIN, name: "রহিম" })));
  assert.ok(both.some((r) => r.status === 200));
  assert.equal(await User.countDocuments({ phone: `+88${no}` }), 1);
});

test("samples are shown until a real worker is free", async () => {
  assert.ok((await list()).every((w) => w.sample));
  const w = await worker("আসল মিস্ত্রি", { photo: JPEG });
  const real = await list();
  assert.deepEqual(real.map((x) => [x.name, x.sample, x.fee]), [["আসল মিস্ত্রি", false, 300]]);
  assert.ok(!JSON.stringify(real).includes(w.no.slice(1)), "the phone number is not in the list");
  const photo = await phone().ask("GET", real[0].photo!.replace("/api/", ""));
  assert.equal(photo.raw.headers.get("content-type"), "image/jpeg");
  await w.ask("PATCH", "worker", { on: false });
  assert.ok((await list()).every((x) => x.sample), "a day off hides them");
  process.env.SAMPLE_WORKERS = "false";
  assert.deepEqual(await list(), []);
});

test("one job from call to happy customer, with nothing private shown too early", async () => {
  const w = await worker("জামাল উদ্দিন"), other = await worker("অন্য মিস্ত্রি"), c = await person("নুসরাত জাহান");
  const made = await c.ask("POST", "jobs", { ...JOB, askedId: w.id, voice: VOICE, photo: JPEG });
  assert.equal(made.status, 200, made.said);
  const id = made.body.id;
  let mine = made.body.me.jobs[0];
  assert.equal(mine.status, "open"); assert.equal(mine.asked.name, "জামাল উদ্দিন"); assert.equal(mine.asked.phone, null);

  const [offer] = (await w.me()).worker!.offers;
  assert.equal(offer.forMe, true); assert.equal(offer.address, null); assert.equal(offer.phone, null); assert.equal(offer.fee, 300);
  assert.deepEqual((await other.me()).worker!.offers, [], "only the chosen worker is asked");
  assert.equal((await other.ask("POST", `jobs/${id}/take`)).status, 409);
  const voice = offer.voice!.replace("/api/", "");
  assert.equal((await w.ask("GET", voice)).status, 200);
  assert.equal((await other.ask("GET", voice)).status, 404);
  assert.equal((await phone().ask("GET", voice)).status, 404);
  const part = await w.ask("GET", voice, undefined, { range: "bytes=5-" });
  assert.equal(part.status, 206); assert.equal(await part.raw.text(), "sound");

  const active = (await w.ask("POST", `jobs/${id}/take`)).body.me.worker.active;
  assert.equal(active.phone, `+88${c.no}`); assert.equal(active.address, JOB.address);
  mine = (await c.me()).jobs[0];
  assert.equal(mine.status, "accepted"); assert.equal(mine.worker!.phone, `+88${w.no}`);
  assert.ok(!(await list()).some((x) => x.id === w.id), "somebody at work is not offered to others");

  const paid = (await w.ask("POST", `jobs/${id}/earned`, { money: 850 })).body.me.worker;
  assert.equal(paid.active, null); assert.equal(paid.earned, 850); assert.equal(paid.jobsDone, 1);
  mine = (await c.me()).jobs[0];
  assert.equal(mine.status, "done"); assert.equal(mine.paid, 850); assert.equal(mine.worker!.phone, null);
  assert.equal((await c.ask("POST", `jobs/${id}/rate`, { mood: 3 })).status, 200);
  assert.equal((await c.ask("POST", `jobs/${id}/rate`, { mood: 1 })).status, 409, "one opinion per job");
  const [best] = await list();
  assert.deepEqual([best.name, best.happy, best.jobs], ["জামাল উদ্দিন", 1, 1]);
});

test("when everyone is told, only the first yes counts", async () => {
  const ws = [await worker("এক"), await worker("দুই"), await worker("তিন")], c = await person("ক্রেতা");
  const wrongArea = await worker("দূরের", { area: "uttara" }), wrongTrade = await worker("ইলেকট্রিক", { trades: ["electrician"] });
  const { id } = (await c.ask("POST", "jobs", JOB)).body;
  assert.equal((await wrongArea.me()).worker!.offers.length + (await wrongTrade.me()).worker!.offers.length, 0);
  const all = await Promise.all(ws.map((w) => w.ask("POST", `jobs/${id}/take`)));
  assert.deepEqual(all.map((r) => r.status).sort(), [200, 409, 409]);
  assert.equal((await c.me()).jobs[0].status, "accepted");
});

test("a worker has one job at a time", async () => {
  const w = await worker("একা"), a = await person("প্রথম"), b = await person("দ্বিতীয়");
  const ids = await Promise.all([a, b].map(async (c) => (await c.ask("POST", "jobs", { ...JOB, askedId: w.id })).body.id));
  const both = await Promise.all(ids.map((id) => w.ask("POST", `jobs/${id}/take`)));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  const states = [(await a.me()).jobs[0].status, (await b.me()).jobs[0].status].sort();
  assert.deepEqual(states, ["accepted", "missed"], "the other customer is told at once");
  const late = await (await person("তৃতীয়")).ask("POST", "jobs", { ...JOB, askedId: w.id });
  assert.equal(late.status, 409); assert.match(late.said!, /এখন আসতে পারবেন না/);
});

test("saying no, giving back and cancelling reach the other person", async () => {
  const w = await worker("মানিক"), w2 = await worker("রতন"), c = await person("ফারহানা");
  let id = (await c.ask("POST", "jobs", { ...JOB, askedId: w.id })).body.id;
  await w.ask("POST", `jobs/${id}/refuse`);
  assert.equal((await c.me()).jobs[0].status, "missed");

  id = (await c.ask("POST", "jobs", JOB)).body.id;
  await w.ask("POST", `jobs/${id}/take`);
  await w.ask("POST", `jobs/${id}/giveback`);
  assert.equal((await c.me()).jobs[0].status, "open");
  assert.equal((await w.me()).worker!.offers.length, 0, "not offered to the same worker again");
  await w2.ask("POST", `jobs/${id}/refuse`);
  assert.equal((await c.me()).jobs[0].status, "missed", "nobody is left to ask");

  id = (await c.ask("POST", "jobs", JOB)).body.id;
  await w.ask("POST", `jobs/${id}/take`);
  await c.ask("POST", `jobs/${id}/cancel`);
  const after = (await w.me()).worker!;
  assert.equal(after.active, null); assert.equal(after.calledOff!.name, "ফারহানা");
  assert.equal((await w.ask("POST", `jobs/${id}/seen`)).body.me.worker.calledOff, null);
  assert.equal((await c.ask("POST", `jobs/${id}/cancel`)).status, 409);
});

test("a sample worker says yes after a few seconds and has no phone number", async () => {
  const c = await person("ইমরান");
  const [s] = await list();
  const { id } = (await c.ask("POST", "jobs", { ...JOB, askedId: s.id })).body;
  assert.equal((await c.me()).jobs[0].status, "open");
  await Job.updateOne({ _id: id }, { $set: { createdAt: new Date(Date.now() - 7000) } });
  const j = (await c.me()).jobs[0];
  assert.equal(j.status, "accepted"); assert.equal(j.worker!.sample, true); assert.equal(j.worker!.phone, null); assert.equal(j.fee, s.fee);
  assert.equal((await c.ask("POST", `jobs/${id}/finish`, { money: 500 })).body.me.jobs[0].paid, 500);
});

test("nobody can touch somebody else's job", async () => {
  const w = await worker("কামাল"), c = await person("তানভীর"), x = await person("অচেনা");
  const { id } = (await c.ask("POST", "jobs", { ...JOB, askedId: w.id })).body;
  await w.ask("POST", `jobs/${id}/take`);
  for (const [what, body] of [["cancel"], ["finish", { money: 5 }], ["rate", { mood: 1 }], ["take"], ["earned", { money: 5 }], ["giveback"]] as const) {
    const r = await x.ask("POST", `jobs/${id}/${what}`, body ?? {});
    assert.ok(r.status === 409 || r.status === 403, `${what} ${r.status}`);
  }
  await x.ask("POST", `jobs/${id}/refuse`); await x.ask("POST", `jobs/${id}/seen`);
  assert.equal((await c.me()).jobs[0].status, "accepted");
  assert.deepEqual((await x.me()).jobs, []);
});

test("bad requests are refused with words a person can read", async () => {
  const c = await person("সুমন"), w = await worker("নিজে");
  assert.equal((await phone().ask("POST", "jobs", JOB)).status, 401);
  assert.equal((await phone().ask("POST", "login", { phone: number(), pin: PIN, name: "ক খ" }, { origin: "https://bad.example" })).status, 403);
  for (const bad of [{ trade: "king" }, { area: "moon" }, { address: "" }, { day: "someday" }, { photo: "data:text/html;base64,PGI+" }, { voice: "data:audio/webm;base64," }, { askedId: { $ne: null } }]) {
    const r = await c.ask("POST", "jobs", { ...JOB, ...bad });
    assert.equal(r.status, 400, JSON.stringify(bad)); assert.match(r.said!, /[\u0980-\u09FF]/);
  }
  assert.equal((await c.ask("POST", "login", { phone: { $ne: "" }, pin: PIN })).status, 400);
  assert.equal((await w.ask("POST", "jobs", { ...JOB, askedId: w.id })).status, 400, "calling yourself");
  assert.equal((await c.ask("PUT", "worker", { ...CARD, name: "সুমন", fee: 9 })).status, 400);
  assert.equal((await c.ask("PATCH", "worker", { on: true })).status, 403);
  assert.equal((await c.ask("GET", "nowhere")).status, 404);
  assert.equal(await Job.countDocuments(), 0); assert.equal(await File.countDocuments(), 0);
});

test("a request nobody answered ends by itself, and days are counted in Bangladesh time", async () => {
  await worker("ধীর"); const c = await person("অপেক্ষা");
  const { id } = (await c.ask("POST", "jobs", JOB)).body;
  await Job.updateOne({ _id: id }, { $set: { openUntil: new Date(Date.now() - 1) } });
  assert.equal((await c.me()).jobs[0].status, "missed");
  const evening = Date.parse("2026-12-29T14:00:00Z"); // 8 at night in Dhaka
  assert.equal(waitsUntil("now", evening).toISOString(), "2026-12-29T17:00:00.000Z");
  assert.equal(waitsUntil("today", evening).toISOString(), "2026-12-29T18:00:00.000Z");
  assert.equal(waitsUntil("tomorrow", evening).toISOString(), "2026-12-30T18:00:00.000Z");
  assert.equal(waitsUntil("tomorrow", Date.parse("2026-12-29T19:00:00Z")).toISOString(), "2026-12-31T18:00:00.000Z");
});

test("deleting everything really deletes it, and tells the worker", async () => {
  const w = await worker("আলম", { photo: JPEG }), c = await person("বিদায়");
  const { id } = (await c.ask("POST", "jobs", { ...JOB, askedId: w.id, photo: JPEG })).body;
  await w.ask("POST", `jobs/${id}/take`);
  await c.ask("DELETE", "me");
  assert.equal(await c.me(), null);
  const left = JSON.stringify([await User.find().lean(), await Job.find().lean()]);
  for (const secret of ["বিদায়", c.no.slice(1), JOB.address, JOB.note]) assert.ok(!left.includes(secret), secret);
  assert.equal(await File.countDocuments(), 1, "only the worker's own photo is left");
  assert.equal((await w.me()).worker!.calledOff!.name, "ক্রেতা");
  await w.ask("DELETE", "me");
  assert.equal(await User.countDocuments() + await File.countDocuments() + await Session.countDocuments(), 0);
});
