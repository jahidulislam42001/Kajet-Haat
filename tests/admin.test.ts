import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import nodemailer from "nodemailer";
import { startMongo } from "../scripts/mongo.mjs";
import { Admin, AdminLink, AdminLog, AdminSession, connect, disconnect, File, HiddenSample, Job, Limit, newId, Session, User } from "../server/db.ts";
import { handle } from "../server/api.ts";
import { letters } from "../server/mail.ts";
import type { AdminDid, AdminJob, AdminPerson, Contact, Overview, Page, People, Rows } from "../lib/admin-types.ts";
import { reasonToSave, WORDS } from "../lib/admin-words.ts";
import { findWorkers, WORKERS } from "../lib/people.ts";
import type { Me } from "../lib/types.ts";

const JPEG = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6]).toString("base64");
const VOICE = "data:audio/webm;codecs=opus;base64," + Buffer.from("some sound").toString("base64");
const PIN = "2580", PASSWORD = "haat-er-chabi-9";
const ALL = [User, Session, Job, File, Limit, Admin, AdminSession, AdminLink, AdminLog, HiddenSample];

let mongo: Awaited<ReturnType<typeof startMongo>>;
before(async () => { mongo = await startMongo(); process.env.MONGODB_URI = mongo.getUri("test"); await connect(); });
beforeEach(async () => { for (const m of ALL) await (m as any).deleteMany({}); letters().length = 0; process.env.KAJER_HAAT_LOCAL = "1"; delete process.env.VERCEL; });
after(async () => { await disconnect(); await mongo.stop(); });

/** One browser. It keeps the customer's cookie and the admin's cookie apart, as a real one does. */
function browser() {
  const jar = new Map<string, string>();
  const ask = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    const r = await handle(new Request(`http://localhost/api/${path}`, { method, headers: { host: "localhost", cookie, "accept-language": "bn", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) }));
    const [k, v] = r.headers.get("set-cookie")?.split(";")[0].split("=") ?? [];
    if (k) { if (v) jar.set(k, v); else jar.delete(k); }
    const json = r.headers.get("content-type")?.includes("json") ? await r.clone().json() : null;
    return { status: r.status, body: json, raw: r, said: json?.error?.message as string | undefined };
  };
  return { ask, jar, me: async () => (await ask("GET", "me")).body.me as Me };
}
let n = 0;
async function person(name: string) {
  const p = browser(), no = `018${String(10000000 + ++n)}`;
  const r = await p.ask("POST", "login", { phone: no, pin: PIN, name });
  assert.equal(r.status, 200, r.said);
  return { ...p, no, id: (await User.findOne({ phone: `+88${no}` }).lean())!._id };
}
async function worker(name: string, more: object = {}) {
  const p = await person(name);
  assert.equal((await p.ask("PUT", "worker", { trades: ["plumber"], area: "mirpur", fee: 300, photo: null, look: 26, name, ...more })).status, 200);
  return p;
}
const JOB = { trade: "plumber", area: "mirpur", address: "গোপন বাসা ১২, রোড ৫", day: "now", note: "কল থেকে পানি পড়ে", voice: null, photo: null, askedId: null };
const secretOf = (i = 0) => letters()[0].links[i].href.split("#")[1];

/** Signs up, and is approved from the owner's mailbox. */
async function admin(name = "নাদিয়া", email = `a${++n}@example.com`) {
  const b = browser();
  assert.equal((await b.ask("POST", "admin/signup", { name, email, password: PASSWORD })).body.status, "pending");
  const review = secretOf();
  assert.equal((await browser().ask("POST", "admin/request/decide", { token: review, yes: true })).body.status, "approved");
  const r = await b.ask("POST", "admin/login", { email, password: PASSWORD });
  assert.equal(r.status, 200, r.said);
  return { ...b, email, review, id: r.body.me.id as string };
}

test("becoming an admin takes a yes from the owner's mailbox, and the browser that signed up is told", async () => {
  const b = browser(), email = "Notun@Example.com", signUp = { name: "নতুন   মানুষ", email, password: PASSWORD };
  for (const wrong of [{ password: "short" }, { password: "password123" }, { name: " " }, { email: "notun" }]) assert.equal((await b.ask("POST", "admin/signup", { ...signUp, ...wrong })).status, 400);
  assert.equal(await Admin.countDocuments(), 0);
  const r = await b.ask("POST", "admin/signup", signUp), { ticket } = r.body;
  assert.equal(r.status, 200, r.said); assert.equal(r.body.status, "pending"); assert.equal(r.raw.headers.get("set-cookie"), null, "nobody is let in yet");
  const where = async (body: object = { ticket }) => (await b.ask("POST", "admin/signup/status", body));
  assert.equal((await where()).body.status, "pending");

  const wait = await b.ask("POST", "admin/login", { email, password: PASSWORD });
  assert.equal(wait.status, 403); assert.match(wait.said!, /অনুমোদনের অপেক্ষায়/);
  assert.equal((await b.ask("POST", "admin/login", { email, password: "wrong-one-1" })).status, 401);
  assert.equal((await b.ask("GET", "admin/people")).status, 401);

  assert.equal(letters().length, 1, "one email, and it goes to the owner"); assert.notEqual(letters()[0].to, "notun@example.com");
  assert.match(letters()[0].subject, /^নতুন মানুষ wants to be an admin/); assert.match(letters()[0].lines.join(), /has not checked/);
  const token = secretOf(), inbox = browser();
  assert.deepEqual((await inbox.ask("POST", "admin/request", { token })).body, { name: "নতুন মানুষ", email: "notun@example.com", status: "pending", own: false });
  assert.equal((await where()).body.status, "pending", "looking changes nothing");
  assert.equal((await inbox.ask("POST", "admin/request/decide", { token: ticket, yes: true })).status, 400, "the ticket cannot approve");
  await inbox.ask("POST", "admin/request/decide", { token, yes: true });
  assert.equal((await where()).body.status, "approved");
  assert.equal(letters()[0].to, "notun@example.com"); assert.match(letters()[0].links[0].href, /\/admin\?approved=yes$/);
  assert.equal((await b.ask("POST", "admin/login", { email, password: PASSWORD })).status, 200);
  assert.equal((await b.ask("GET", "admin/people")).status, 200);

  await inbox.ask("POST", "admin/request/decide", { token, yes: false });
  assert.equal((await b.ask("GET", "admin/people")).status, 401, "taken away with the same link, at once");
  assert.equal((await b.ask("POST", "admin/login", { email, password: PASSWORD })).status, 403);
  assert.equal((await where()).body.status, null, "once they were in, the ticket is gone");
  const no = (await b.ask("POST", "admin/signup", { ...signUp, email: "na@example.com" })).body.ticket;
  await inbox.ask("POST", "admin/request/decide", { token: secretOf(), yes: false });
  assert.equal((await where({ ticket: no })).body.status, "rejected"); assert.match(letters()[0].subject, /অ্যাডমিন অ্যাকাউন্ট/);
  const saved = JSON.stringify([await Admin.find().lean(), await AdminLink.find().lean(), await AdminSession.find().lean()]);
  for (const secret of [PASSWORD, token, ticket]) assert.ok(!saved.includes(secret), "secrets are not stored as they are");

  assert.equal((await where({ ticket: "x".repeat(43) })).body.status, null, "an unknown ticket says nothing"); assert.equal((await where({})).status, 400);
  await Admin.deleteMany({}); assert.equal((await where({ ticket: no })).body.status, null);
});

test("signing up again never changes somebody else's password, and never goes round a no", async () => {
  const b = browser(), email = "rahim@example.com", signUp = { name: "রহিম", email, password: PASSWORD };
  await b.ask("POST", "admin/signup", signUp);
  const thief = await browser().ask("POST", "admin/signup", { name: "চোর", email, password: "chorer-chabi-1" });
  assert.equal(thief.status, 409); assert.equal(thief.body.ticket, undefined); assert.equal(letters().length, 1);
  assert.equal((await b.ask("POST", "admin/signup", signUp)).body.status, "pending", "the same person may ask the owner again");
  assert.equal(letters().length, 2); assert.equal(await Admin.countDocuments(), 1);
  await browser().ask("POST", "admin/request/decide", { token: secretOf(), yes: true });
  assert.equal((await b.ask("POST", "admin/signup", signUp)).status, 409, "there is an account already");
  assert.equal((await browser().ask("POST", "admin/login", { email, password: "chorer-chabi-1" })).status, 401);
  assert.equal((await b.ask("POST", "admin/login", { email, password: PASSWORD })).status, 200);
  await Admin.updateOne({ email }, { $set: { status: "rejected" } });
  assert.equal((await b.ask("POST", "admin/signup", signUp)).status, 403);

  const both = await Promise.all([PASSWORD, "onno-chabi-55"].map((password) => browser().ask("POST", "admin/signup", { ...signUp, email: "two@example.com", password })));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409], "two at the same moment: one of them");
  assert.equal(await Admin.countDocuments({ email: "two@example.com" }), 1);
});

test("when the owner's email cannot be sent nothing is kept, so the next try starts clean", async (t) => {
  const sent: { to: { address: string }; subject: string; text: string; html: string }[] = [];
  let broken = true;
  t.mock.method(nodemailer, "createTransport", () => ({ sendMail: async (m: any) => { if (broken) throw Object.assign(new Error("no"), { code: "EAUTH" }); sent.push(m); } }));
  t.mock.method(console, "error", () => {});
  Object.assign(process.env, { SMTP_USER: "site@example.com", SMTP_PASSWORD: "abcd efgh", SITE_URL: "https://haat.example/" });
  try {
    const b = browser(), signUp = { name: "<b>নাদিয়া</b>", email: "nadia@example.com", password: PASSWORD };
    assert.equal((await b.ask("POST", "admin/signup", signUp)).status, 502);
    assert.deepEqual([await Admin.countDocuments(), await AdminLink.countDocuments()], [0, 0]);
    broken = false;
    assert.equal((await b.ask("POST", "admin/signup", { ...signUp, password: "onno-chabi-55" })).status, 200);
    assert.equal(sent.length, 1); assert.equal(sent[0].to.address, "site@example.com"); assert.ok(!sent[0].html.includes("<b>নাদিয়া"));
    const token = sent[0].text.match(/https:\/\/haat\.example\/admin\/request\?do=yes#([\w-]{43})/)![1];
    await browser().ask("POST", "admin/request/decide", { token, yes: true });
    assert.equal(sent[1].to.address, "nadia@example.com"); assert.match(sent[1].text, /https:\/\/haat\.example\/admin\?approved=yes/);
    assert.equal((await b.ask("POST", "admin/login", { email: signUp.email, password: "onno-chabi-55" })).status, 200);
  } finally { for (const k of ["SMTP_USER", "SMTP_PASSWORD", "SITE_URL"]) delete process.env[k]; }
});

test("passwords cannot be guessed", async () => {
  const a = await admin(), b = browser();
  const tries = await Promise.all(Array.from({ length: 12 }, (_, i) => b.ask("POST", "admin/login", { email: a.email, password: `guess-number-${i}` })));
  assert.equal(tries.filter((t) => t.status === 401).length, 8); assert.equal(tries.filter((t) => t.status === 429).length, 4);
  for (const bad of [{ email: { $ne: "" }, password: PASSWORD }, { email: a.email, password: { $ne: "" } }]) assert.equal((await b.ask("POST", "admin/login", bad)).status, 400);
});

test("nobody else gets in: not customers, not other websites, and not without a database on this computer", async () => {
  const c = await worker("করিম"), id = c.id;
  for (const [m, path] of [["GET", "overview"], ["GET", "people"], ["GET", "jobs"], ["GET", "log"], ["GET", "records"], ["GET", "records/people"], ["PUT", "me"], ["POST", "me/password"], ["POST", `people/${id}/delete`], ["POST", `people/${id}/ban`], ["POST", "records/people"]] as const)
    assert.equal((await c.ask(m, `admin/${path}`, m === "GET" ? undefined : {})).status, 401, path);
  const a = await admin();
  assert.equal((await a.ask("POST", `admin/people/${id}/delete`, {}, { origin: "https://bad.example" })).status, 403);
  assert.equal((await a.ask("GET", "me")).body.me, null, "an admin is not a customer");
  assert.equal(await User.countDocuments(), 1);

  assert.equal((await browser().ask("POST", "admin/demo")).status, 200);
  assert.equal((await browser().ask("GET", "admin/letters")).status, 200);
  for (const change of [() => { process.env.VERCEL = "1"; }, () => { delete process.env.VERCEL; delete process.env.KAJER_HAAT_LOCAL; }]) {
    change();
    assert.equal((await browser().ask("POST", "admin/demo")).status, 404);
    assert.equal((await browser().ask("GET", "admin/letters")).status, 404);
    assert.deepEqual((await browser().ask("GET", "admin/door")).body, { mail: false, local: false, me: null });
    assert.equal((await browser().ask("POST", "admin/signup", { name: "নতুন", email: "n@example.com", password: PASSWORD })).status, 501);
  }
  const uri = process.env.MONGODB_URI; process.env.KAJER_HAAT_LOCAL = "1"; process.env.MONGODB_URI = "mongodb+srv://someone@real.example/kajer-haat";
  assert.equal((await browser().ask("POST", "admin/demo")).status, 404); process.env.MONGODB_URI = uri;
});

test("shutting a worker out: signed out, hidden, off the job, and back again", async () => {
  const a = await admin(), w = await worker("জামাল উদ্দিন"), c = await person("নুসরাত"), other = await person("ইমরান");
  const { id } = (await c.ask("POST", "jobs", { ...JOB, askedId: w.id })).body;
  await w.ask("POST", `jobs/${id}/take`);
  const mine = (await w.ask("POST", "jobs", { ...JOB, trade: "electrician" })).body.id;
  assert.equal((await a.ask("POST", `admin/people/${w.id}/ban`, { reason: "" })).status, 400, "a reason is needed");
  const r = await a.ask("POST", `admin/people/${w.id}/ban`, { reason: "$টাকা নিয়ে আসেননি" });
  assert.equal(r.status, 200, r.said); assert.equal(r.body.item.banned.reason, "$টাকা নিয়ে আসেননি");
  assert.equal(await w.me(), null);
  const login = await w.ask("POST", "login", { phone: w.no, pin: PIN });
  assert.equal(login.status, 403); assert.match(login.said!, /টাকা নিয়ে আসেননি/);
  assert.equal((await browser().ask("POST", "login", { phone: w.no, pin: "9043" })).status, 401, "a stranger is not told");
  assert.equal((await c.me()).jobs[0].status, "missed", "the customer is told");
  assert.equal((await Job.findById(mine).lean())!.status, "cancelled");
  assert.ok((await browser().ask("GET", "workers?trade=plumber&area=mirpur")).body.workers.every((x: any) => x.sample));
  assert.equal((await other.ask("POST", "jobs", { ...JOB, askedId: w.id })).status, 409);
  assert.equal((await a.ask("POST", `admin/people/${w.id}/ban`, { reason: "আবার" })).status, 409);
  assert.equal((await a.ask("POST", `admin/people/${w.id}/unban`, {})).body.item.banned, null);
  assert.equal((await w.ask("POST", "login", { phone: w.no, pin: PIN })).status, 200);
  assert.deepEqual((await browser().ask("GET", "workers?trade=plumber&area=mirpur")).body.workers.map((x: any) => x.name), ["জামাল উদ্দিন"]);
  assert.deepEqual((await a.ask("GET", "admin/log")).body.items.map((l: any) => l.action), ["unban", "ban", "approve"]);
});

test("finding people by name or number, and only what an admin may see of them", async () => {
  const a = await admin(), w = await worker("সালাম মিয়া", { photo: JPEG }), c = await person("রেহানা (নতুন)");
  await c.ask("POST", "jobs", { ...JOB, askedId: w.id, voice: VOICE, photo: JPEG });
  const find = async (q: string, show = "all") => ((await a.ask("GET", `admin/people?show=${show}&q=${encodeURIComponent(q)}`)).body.items as AdminPerson[]).filter((p) => !p.sample).map((p) => p.name);
  assert.deepEqual(await find("সালাম"), ["সালাম মিয়া"]);
  for (const q of [w.no, `+88${w.no}`, w.no.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]), `${w.no.slice(0, 5)}-${w.no.slice(5)}`, w.no.slice(-5)]) assert.deepEqual(await find(q), ["সালাম মিয়া"], q);
  assert.deepEqual(await find("(নতুন)"), ["রেহানা (নতুন)"], "signs are taken as they are");
  assert.deepEqual(await find(".*"), []);
  assert.deepEqual(await find("", "workers"), ["সালাম মিয়া"]); assert.deepEqual(await find("", "customers"), ["রেহানা (নতুন)"]);
  assert.equal((await find("", "unchecked")).length, 2);
  assert.equal((await a.ask("POST", `admin/people/${w.id}/check`, {})).body.item.checked, true);
  assert.deepEqual(await find("", "unchecked"), ["রেহানা (নতুন)"]);
  const jobs = (await a.ask("GET", `admin/jobs?q=${c.no}`)).body.items as AdminJob[];
  assert.equal(jobs.length, 1); assert.equal(jobs[0].worker!.yes, false); assert.equal(jobs[0].voice, true);
  assert.equal(jobs[0].address, JOB.address, "admins see where the job is");
  const photo = await a.ask("GET", jobs[0].photo!.replace("/api/", "")); assert.equal(photo.status, 200); assert.equal(photo.raw.headers.get("content-type"), "image/jpeg");
  for (const b of [browser(), c, w]) assert.equal((await b.ask("GET", jobs[0].photo!.replace("/api/", ""))).status, 401, "but only admins");
  const voice = (await File.findOne({ type: /^audio/ }).lean())!; assert.equal((await a.ask("GET", `admin/files/${voice._id}`)).status, 404, "what was said is nobody else's business");
  let all = "";
  for (const path of ["overview", "people", "jobs", "contacts", `contacts/${c.id}-${w.id}`, "records", ...["people", "jobs", "files", "signins", "admins", "adminins", "links"].map((k) => `records/${k}`)]) {
    const r = await a.ask("GET", `admin/${path}`); assert.equal(r.status, 200, path); all += JSON.stringify(r.body);
  }
  const hidden = ["scrypt", PASSWORD, "some sound", ...(await Session.find().lean()).map((s) => s._id), ...(await AdminSession.find().lean()).map((s) => s._id), ...(await AdminLink.find().lean()).map((s) => s._id)];
  for (const secret of hidden) assert.ok(!all.includes(secret), secret);
});

test("who is in touch with whom: every customer with every worker they booked, the newest first", async () => {
  const a = await admin(), w = await worker("সালাম মিয়া"), x = await worker("জামাল উদ্দিন"), c = await person("রেহানা"), d = await person("নুসরাত");
  const see = async (show = "all", q = "") => (await a.ask("GET", `admin/contacts?show=${show}&q=${encodeURIComponent(q)}`)).body as Page<Contact>;
  const names = async (show?: string, q?: string) => (await see(show, q)).items.map((p) => `${p.customer.name} > ${p.worker.name}`);
  assert.equal((await see()).total, 0);
  const old = (await c.ask("POST", "jobs", { ...JOB, askedId: w.id, voice: VOICE })).body.id;
  await w.ask("POST", `jobs/${old}/take`); await w.ask("POST", `jobs/${old}/earned`, { money: 500 });
  await Job.updateOne({ _id: old }, { $set: { createdAt: new Date(Date.now() - 3 * 86400000) } });
  const again = (await c.ask("POST", "jobs", { ...JOB, askedId: w.id })).body.id;
  await d.ask("POST", "jobs", { ...JOB, askedId: x.id });
  const { items: [first, second], total } = await see();
  assert.equal(total, 2); assert.deepEqual([first.customer.name, first.worker.name, first.jobs, first.numbers, first.status], ["নুসরাত", "জামাল উদ্দিন", 1, false, "open"], "only asked: they do not have each other's number yet");
  assert.deepEqual([second.customer.name, second.worker.name, second.jobs, second.voices, second.numbers, second.status], ["রেহানা", "সালাম মিয়া", 2, 1, true, "open"]);
  assert.ok(second.first < second.last - 86400000); assert.equal(second.customer.phone, `+88${c.no}`);
  assert.deepEqual(((await a.ask("GET", `admin/contacts/${second.id}`)).body.jobs as AdminJob[]).map((j) => j.id), [again, old]);
  assert.deepEqual((await a.ask("GET", `admin/contacts/${c.id}-${x.id}`)).body.jobs, []);

  const both = ["নুসরাত > জামাল উদ্দিন", "রেহানা > সালাম মিয়া"];
  assert.deepEqual(await names("waiting"), both); assert.deepEqual(await names("now"), []); assert.deepEqual(await names("shared"), [both[1]]); assert.deepEqual(await names("sample"), []);
  for (const q of ["রেহানা", c.no, "সালাম", w.no]) assert.deepEqual(await names("all", q), [both[1]], q);
  await w.ask("POST", `jobs/${again}/take`); assert.deepEqual(await names("now"), [both[1]]);

  const SAMPLE = "mirpur-painter-0"; await d.ask("POST", "jobs", { ...JOB, trade: "painter", askedId: SAMPLE });
  const [s] = (await see("sample")).items; assert.deepEqual([s.worker.id, s.worker.sample, s.worker.phone, s.numbers], [SAMPLE, true, null, false]);
  assert.equal((await a.ask("GET", `admin/contacts/${s.id}`)).body.jobs.length, 1);
  assert.deepEqual(((await a.ask("GET", "admin/overview")).body as Overview).newest.contacts.map((p) => p.id), (await see()).items.map((p) => p.id));

  await a.ask("POST", `admin/people/${x.id}/ban`, { reason: "কারণ আছে" }); assert.equal((await see("all", "নুসরাত")).items.find((p) => p.worker.id === x.id)!.worker.banned, true);
  await a.ask("POST", `admin/people/${x.id}/delete`, {}); assert.ok((await see()).items.every((p) => p.customer.name), "a deleted worker does not break the list");
  for (const b of [browser(), c, w]) for (const path of ["contacts", `contacts/${second.id}`]) assert.equal((await b.ask("GET", `admin/${path}`)).status, 401);
  for (const bad of ["contacts/nobody", `contacts/${c.id}`, `contacts/${c.id}-$ne`]) assert.equal((await a.ask("GET", `admin/${bad}`)).status, 404, bad);
});

test("sample workers: listed after the real people, hidden by an admin, and brought back", async () => {
  const a = await admin(), w = await worker("সালাম মিয়া"), c = await person("নুসরাত"), SAMPLE = "mirpur-painter-0";
  const see = async (show = "all", q = "", page = 1) => (await a.ask("GET", `admin/people?show=${show}&page=${page}&q=${encodeURIComponent(q)}`)).body as People;
  const first = await see(), total = WORKERS.length + 2;
  assert.deepEqual([first.total, first.samples, first.pages, first.items.length], [total, WORKERS.length, Math.ceil(total / 20), 20]);
  assert.deepEqual(first.items.slice(0, 3).map((p) => Boolean(p.sample)), [false, false, true]);
  const ids: string[] = [];
  for (let page = 1; page <= first.pages; page++) ids.push(...(await see("all", "", page)).items.map((p) => p.id));
  assert.equal(new Set(ids).size, total, "everybody is on exactly one page"); assert.equal(ids.length, total);
  assert.ok(first.items.filter((p) => p.sample).every((p) => p.phone === ""), "a sample has no number");
  assert.deepEqual([(await see("customers")).samples, (await see("banned")).samples, (await see("unchecked")).samples], [0, 0, 0]);
  assert.equal((await see("sample")).total, WORKERS.length); assert.equal((await see("workers")).total, WORKERS.length + 1);

  for (const q of ["painter mirpur", "রং মিরপুর"]) assert.ok((await see("all", q)).items.every((p) => p.sample && p.area === "mirpur" && p.worker!.trades[0] === "painter") && (await see("all", q)).total > 0, q);
  assert.equal((await see("all", "plumber mirpur")).items[0].id, w.id, "real people are found by their work too");
  assert.deepEqual((await see("all", SAMPLE)).items.map((p) => p.id), [SAMPLE]);

  const list = async () => (await browser().ask("GET", "workers?trade=painter&area=mirpur")).body.workers.map((x: any) => x.id) as string[];
  assert.ok((await list()).includes(SAMPLE));
  const { id } = (await c.ask("POST", "jobs", { ...JOB, trade: "painter", askedId: SAMPLE })).body;
  assert.equal((await a.ask("GET", `admin/jobs?q=${SAMPLE}`)).body.items[0].id, id);
  assert.equal((await browser().ask("POST", `admin/people/${SAMPLE}/hide`, {})).status, 401);
  assert.equal((await a.ask("POST", `admin/people/${SAMPLE}/hide`, {})).body.item.sample.hidden, true);
  assert.equal((await a.ask("POST", `admin/people/${SAMPLE}/hide`, {})).body.item.sample.hidden, true, "twice is fine");
  assert.ok(!(await list()).includes(SAMPLE));
  const mine = (await c.me()).jobs[0]; assert.equal(mine.status, "missed", "the customer is told"); assert.equal(mine.asked!.gone, true);
  assert.equal((await c.ask("POST", "jobs", { ...JOB, trade: "painter", askedId: SAMPLE })).status, 409);
  const { samples } = (await a.ask("GET", "admin/overview")).body as Overview; assert.equal(samples, WORKERS.length - 1);
  assert.equal((await see("sample")).items[0].id, SAMPLE, "hidden ones come first");

  assert.equal((await a.ask("POST", `admin/people/${SAMPLE}/show`, {})).body.item.sample.hidden, false);
  assert.ok((await list()).includes(SAMPLE));
  assert.deepEqual((await a.ask("GET", "admin/log")).body.items.slice(0, 2).map((l: AdminDid) => [l.action, l.kind]), [["show", "sample"], ["hide", "sample"]]);
  for (const [who, what, status] of [["nobody-here-0", "hide", 404], [SAMPLE, "ban", 404], [SAMPLE, "delete", 404], [w.id, "hide", 404]] as const) assert.equal((await a.ask("POST", `admin/people/${who}/${what}`, { reason: "কারণ" })).status, status, `${who} ${what}`);
  process.env.SAMPLE_WORKERS = "false";
  try { const off = await see(); assert.deepEqual([off.total, off.samples], [2, 0]); assert.equal((await a.ask("POST", `admin/people/${SAMPLE}/hide`, {})).status, 404); } finally { delete process.env.SAMPLE_WORKERS; }
});

test("when every sample of a kind is hidden, nobody is offered", async () => {
  const a = await admin(), c = await person("নুসরাত"), all = findWorkers("painter", "mirpur");
  for (const s of all) assert.equal((await a.ask("POST", `admin/people/${s.id}/hide`, {})).status, 200);
  assert.deepEqual((await browser().ask("GET", "workers?trade=painter&area=mirpur")).body.workers, []);
  assert.equal((await c.ask("POST", "jobs", { ...JOB, trade: "painter" })).status, 409);
});

test("stopping a job tells both people, and only finished jobs can be deleted", async () => {
  const a = await admin(), w = await worker("মানিক"), c = await person("ফারহানা");
  const { id } = (await c.ask("POST", "jobs", { ...JOB, askedId: w.id, photo: JPEG })).body;
  await w.ask("POST", `jobs/${id}/take`);
  assert.equal((await a.ask("POST", `admin/jobs/${id}/delete`, {})).status, 409);
  assert.equal((await a.ask("POST", `admin/jobs/${id}/stop`, { reason: "$note ভুয়া ডাক" })).body.item.status, "cancelled");
  assert.equal((await c.me()).jobs[0].stopped, "$note ভুয়া ডাক");
  const off = (await w.me()).worker!; assert.equal(off.active, null); assert.deepEqual(off.calledOff, { id, name: "ফারহানা", stopped: true });
  assert.equal((await a.ask("POST", `admin/jobs/${id}/stop`, { reason: "আবার" })).status, 409);
  assert.equal(await File.countDocuments(), 1);
  assert.equal((await a.ask("POST", `admin/jobs/${id}/delete`, {})).body.gone, true);
  assert.equal(await Job.countDocuments() + await File.countDocuments(), 0);
  assert.equal((await a.ask("POST", `admin/jobs/${id}/delete`, {})).status, 404);
});

test("the figures count real work only", async () => {
  const a = await admin(), w = await worker("আলম"), c = await person("তানভীর");
  const real = (await c.ask("POST", "jobs", { ...JOB, askedId: w.id })).body.id;
  await w.ask("POST", `jobs/${real}/take`); await w.ask("POST", `jobs/${real}/earned`, { money: 850 }); await c.ask("POST", `jobs/${real}/rate`, { mood: 1 });
  const sample = (await c.ask("POST", "jobs", { ...JOB, trade: "painter" })).body.id;
  await Job.updateOne({ _id: sample }, { $set: { createdAt: new Date(Date.now() - 9000) } });
  await c.me(); await c.ask("POST", `jobs/${sample}/finish`, { money: 5000 });
  const { _id, mood, ...like } = (await Job.findById(real).lean())!, again = (status: string, more = {}) => ({ ...like, _id: newId(), status, createdAt: new Date(Date.now() - 30 * 86400000), ...more });
  await Job.create([again("missed"), again("cancelled"), again("cancelled"), again("cancelled", { sampleId: "sample-1" })] as any);
  const o = (await a.ask("GET", "admin/overview")).body as Overview;
  assert.deepEqual([o.missed, o.cancelled], [1, 2], "all of them, however old, but no sample worker's");
  assert.deepEqual([o.people, o.newPeople, o.workers, o.workersOn, o.done, o.doneThisWeek, o.money, o.waiting, o.going], [2, 2, 1, 1, 1, 1, 850, 0, 0]);
  assert.deepEqual(o.look, { unchecked: 2, unhappy: 1, missed: 0, sample: 1, banned: 0 });
  assert.equal(o.newest.jobs.length, 5); assert.equal(o.newest.people[1].worker!.earned, 850);
});

test("the database: deleting one, deleting all, and what stays", async () => {
  const a = await admin("প্রথম"), b = await admin("দ্বিতীয়"), w = await worker("রতন", { photo: JPEG }), c = await person("বিদায়");
  const { id } = (await c.ask("POST", "jobs", { ...JOB, askedId: w.id, voice: VOICE })).body;
  const see = async (k: string, q = "") => (await a.ask("GET", `admin/records/${k}?q=${encodeURIComponent(q)}`)).body as Rows;
  const drop = (k: string, body: object) => a.ask("POST", `admin/records/${k}`, body);
  assert.equal((await see("jobs")).free, 0); assert.ok((await see("jobs")).items[0].kept);
  assert.equal((await drop("jobs", { id })).status, 409, "a running job stays");

  const mine = (await see("admins")).items.find((r) => r.title === "প্রথম")!; assert.ok(mine.kept);
  assert.equal((await drop("admins", { id: mine.id })).status, 409);
  assert.equal((await drop("adminins", { all: true, count: "১" })).status, 200, "only the other admin's");
  assert.equal((await a.ask("GET", "admin/overview")).status, 200); assert.equal((await b.ask("GET", "admin/overview")).status, 401);
  assert.equal((await drop("links", { all: true, count: "0" })).status, 409, "the links that take access away stay");
  assert.equal((await drop("admins", { all: true, count: "1" })).status, 200);
  assert.equal((await browser().ask("POST", "admin/request", { token: b.review })).status, 400);
  assert.equal(await Admin.countDocuments(), 1);

  const voice = (await see("files", "বিদায়")).items; assert.equal(voice.length, 1);
  await drop("files", { id: voice[0].id }); assert.equal((await Job.findById(id).lean())!.voiceId, null);
  const [photo] = (await see("files")).items; await drop("files", { id: photo.id }); assert.equal((await w.me()).worker!.photo, null);
  assert.equal((await drop("signins", { id: (await see("signins", "রতন")).items[0].id })).status, 200); assert.equal(await w.me(), null); assert.ok(await c.me());

  assert.equal((await drop("people", { all: true, count: "3" })).status, 400, "the number has to be right");
  assert.equal((await drop("people", { all: true, count: "" })).status, 400);
  assert.equal((await drop("people", { all: true, count: "২" })).body.deleted, 2);
  assert.equal(await User.countDocuments() + await Session.countDocuments(), 0);
  assert.equal((await Job.findById(id).lean())!.address, "");
  assert.equal((await drop("log", { all: true, count: "1" })).status, 404, "the log cannot be deleted");
  assert.ok((await AdminLog.countDocuments()) > 5);
  assert.equal((await a.ask("GET", "admin/records/__proto__")).status, 404);
});

test("an admin's own profile, and a forgotten password", async () => {
  const a = await admin(), elsewhere = browser();
  const r = await a.ask("PUT", "admin/me", { name: "নাদিয়া হক", role: "মানুষের দেখাশোনা", phone: "০১৭১২-৩৪৫৬৭৮", photo: JPEG });
  assert.equal(r.status, 200, r.said); assert.equal(r.body.me.name, "নাদিয়া হক");
  const photo = r.body.me.photo.replace("/api/", "");
  assert.equal((await a.ask("GET", photo)).raw.headers.get("content-type"), "image/jpeg");
  assert.equal((await elsewhere.ask("GET", photo)).status, 401); assert.equal((await elsewhere.ask("GET", photo.replace("admin/", ""))).status, 404);
  await a.ask("PUT", "admin/me", { ...r.body.me, role: "", id: undefined, email: undefined }); assert.equal(await File.countDocuments(), 1, "the same photo is kept");

  await elsewhere.ask("POST", "admin/login", { email: a.email, password: PASSWORD });
  assert.equal((await a.ask("POST", "admin/me/password", { old: "not-this-one", password: "notun-chabi-77" })).status, 400);
  assert.equal((await a.ask("POST", "admin/me/password", { old: PASSWORD, password: "notun-chabi-77" })).status, 200);
  assert.equal((await a.ask("GET", "admin/log")).status, 200); assert.equal((await elsewhere.ask("GET", "admin/log")).status, 401);

  const sent = letters().length;
  assert.deepEqual((await elsewhere.ask("POST", "admin/forgot", { email: "nobody@example.com" })).body, { ok: true }); assert.equal(letters().length, sent);
  assert.deepEqual((await elsewhere.ask("POST", "admin/forgot", { email: a.email })).body, { ok: true });
  const token = secretOf();
  assert.equal((await elsewhere.ask("POST", "admin/password", { token, password: "arek-chabi-88" })).status, 200);
  assert.equal((await elsewhere.ask("POST", "admin/password", { token, password: "arek-chabi-99" })).status, 400, "a link works once");
  assert.equal((await a.ask("GET", "admin/log")).status, 401, "everyone else is signed out");
  assert.equal((await elsewhere.ask("GET", "admin/log")).status, 200);
  await elsewhere.ask("DELETE", "admin/login"); assert.equal((await elsewhere.ask("GET", "admin/door")).body.me, null);
});

test("an admin can work in English, while the other side still reads Bangla", async () => {
  const BANGLA = /[\u0980-\u09ff]/, EN = { "accept-language": "en" };
  const clean = (x: unknown, where: string) => assert.doesNotMatch(JSON.stringify(x), BANGLA, where);
  const b = browser(), en = (method: string, path: string, body?: unknown) => b.ask(method, `admin/${path}`, body, EN);
  const email = "english@example.com", signUp = { name: "Nadia", email, password: PASSWORD };
  const wrong = async (status: number, method: string, path: string, body?: unknown) => { const r = await en(method, path, body); assert.equal(r.status, status, path); assert.ok(r.said, path); clean(r.said, path); };

  await wrong(401, "GET", "overview"); await wrong(400, "POST", "signup", { ...signUp, name: "" }); await wrong(400, "POST", "signup", { ...signUp, email: "x" });
  await wrong(400, "POST", "signup", { ...signUp, password: "short" }); await wrong(400, "POST", "signup", { ...signUp, password: "password1" }); await wrong(400, "POST", "signup", { ...signUp, name: "n".repeat(99) });
  await wrong(400, "POST", "signup", {}); await wrong(400, "POST", "request", { token: "x" }); await wrong(401, "POST", "login", { email, password: "nobody-here" }); await wrong(404, "POST", "nowhere/at/all").catch(() => wrong(401, "POST", "nowhere/at/all"));
  await wrong(400, "POST", "signup/status", { ticket: "1" });
  assert.equal((await en("POST", "signup", signUp)).body.status, "pending");
  await wrong(409, "POST", "signup", { ...signUp, password: "onno-chabi-55" });
  await wrong(403, "POST", "login", { email, password: PASSWORD });
  // Approved by somebody whose browser is in Bangla: the letter is still in the new admin's language.
  assert.equal((await browser().ask("POST", "admin/request/decide", { token: secretOf(), yes: true })).status, 200);
  await wrong(409, "POST", "signup", signUp);
  await en("POST", "forgot", { email });
  assert.equal(letters().length, 3); clean(letters(), "letters");
  await b.ask("POST", "admin/forgot", { email }); assert.match(letters()[0].subject, BANGLA);
  assert.equal((await en("POST", "login", { email, password: PASSWORD })).status, 200);

  const w = await worker("Jamal"), w2 = await worker("Kamal", { photo: JPEG }), c = await person("Sara"), job = { ...JOB, address: "House 5", note: "Tap leaks" };
  const { id } = (await c.ask("POST", "jobs", { ...job, askedId: w.id })).body;
  await w.ask("POST", `jobs/${id}/take`);
  await wrong(409, "POST", `jobs/${id}/delete`, {}); await wrong(400, "POST", `jobs/${id}/stop`, { reason: "" });
  assert.equal((await en("POST", `jobs/${id}/stop`, { reason: "ভুয়া ডাক" })).status, 200);
  await wrong(409, "POST", `jobs/${id}/stop`, { reason: "again" });
  assert.equal((await en("POST", `people/${w.id}/ban`, { reason: "খারাপ ব্যবহার করেছেন" })).status, 200);
  await wrong(409, "POST", `people/${w.id}/ban`, { reason: "again" }); await wrong(409, "POST", `people/${c.id}/unban`, {});
  await en("POST", `people/${w.id}/check`, {});
  await c.ask("POST", "jobs", { ...job, askedId: w2.id, voice: VOICE });

  // A ready-made reason is saved in Bangla and only translated on the admin's screen.
  assert.match((await browser().ask("POST", "login", { phone: w.no, pin: PIN }, EN)).said!, /কারণ: খারাপ ব্যবহার করেছেন/);
  assert.equal((await c.me()).jobs.find((j) => j.id === id)!.stopped, "ভুয়া ডাক");
  for (const [bn, english] of [["খারাপ ব্যবহার করেছেন", "Behaved badly"], ["ভুয়া ডাক", "Fake booking"]]) {
    assert.equal(WORDS.en.reason(bn), english); assert.equal(WORDS.bn.reason(bn), bn); assert.equal(reasonToSave(english), bn);
  }
  assert.equal(reasonToSave(" My own words "), "My own words"); assert.equal(WORDS.en.reason("My own words"), "My own words");

  for (const k of (await en("GET", "records")).body.shelves) {
    const r = (await en("GET", `records/${k.id}`)).body as Rows;
    assert.ok(r.items.length, k.id); clean(r, k.id); assert.doesNotMatch(WORDS.en.shelf(k.id), BANGLA);
    assert.match(JSON.stringify((await b.ask("GET", `admin/records/${k.id}`)).body.hidden), BANGLA);
  }
  await wrong(400, "POST", "records/people", { all: true, count: "99" }); await wrong(404, "GET", "records/nothing"); await wrong(400, "POST", "me/password", { old: "not-this-one", password: "notun-chabi-77" });
  assert.equal((await en("POST", "records/signins", { all: true, count: "2" })).body.deleted, 2);

  // The log holds no words of its own, so each admin reads it in their own language.
  const log = (await en("GET", "log")).body.items as AdminDid[];
  clean(log.map((l) => ({ ...l, reason: WORDS.en.reason(l.reason) })), "log");
  assert.deepEqual([log[0].action, log[0].about, log[0].count], ["clear", "signins", 2]);
  const stop = log.find((l) => l.action === "stop")!;
  assert.equal(WORDS.en.job(stop.about, stop.target), "Plumber, Sara"); assert.equal(WORDS.bn.job(stop.about, stop.target), "পানির মিস্ত্রি, Sara");
  assert.equal(log.at(-1)!.who, "", "approved from the mailbox");
});

test("the owner approves their own account from their own mailbox, and no other admin can delete them", async () => {
  process.env.ADMIN_INBOX = " Owner@Example.com ";
  try {
    const b = browser(), email = "owner@example.com", signUp = { name: "মালিক", email, password: PASSWORD };
    // A stranger who uses the owner's address gets nowhere, and does not keep the owner out.
    await browser().ask("POST", "admin/signup", { ...signUp, password: "chorer-chabi-1" });
    assert.equal(letters()[0].to, email); assert.match(letters()[0].subject, /Is this you/);
    assert.equal((await browser().ask("POST", "admin/request", { token: secretOf() })).body.own, true);
    await browser().ask("POST", "admin/request/decide", { token: secretOf(), yes: false });
    assert.equal((await browser().ask("POST", "admin/login", { email, password: "chorer-chabi-1" })).status, 403);

    assert.equal((await b.ask("POST", "admin/signup", signUp)).body.status, "pending");
    await browser().ask("POST", "admin/request/decide", { token: secretOf(), yes: true });
    assert.equal((await browser().ask("POST", "admin/login", { email, password: "chorer-chabi-1" })).status, 401);
    const r = await b.ask("POST", "admin/login", { email, password: PASSWORD });
    assert.equal(r.status, 200, r.said); assert.equal(r.body.me.email, email);

    // Everybody else still needs the owner's yes, which is asked for in the owner's mailbox.
    const other = browser(), asked = await other.ask("POST", "admin/signup", { ...signUp, email: "owner+1@example.com" });
    assert.equal(asked.body.status, "pending"); assert.equal(asked.raw.headers.get("set-cookie"), null);
    assert.equal(letters()[0].to, email);
    assert.equal((await other.ask("GET", "admin/overview")).status, 401);
    await Admin.updateOne({ email: "owner+1@example.com" }, { $set: { status: "approved" } });
    assert.equal((await other.ask("POST", "admin/login", { email: "owner+1@example.com", password: PASSWORD })).status, 200);
    const rows = (await other.ask("GET", "admin/records/admins")).body as Rows;
    assert.equal(rows.free, 0); assert.ok(rows.items.every((x) => x.kept));
    assert.equal((await other.ask("POST", "admin/records/admins", { id: r.body.me.id })).status, 409);
    assert.equal(await Admin.countDocuments({ email }), 1);
    assert.doesNotMatch(JSON.stringify((await browser().ask("GET", "admin/door")).body), /owner@/, "the address is not shown to strangers");
  } finally { delete process.env.ADMIN_INBOX; }
});
