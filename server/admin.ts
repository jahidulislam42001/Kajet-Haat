/**
 * The admin panel: figures, people, jobs, who is in touch with whom, and a log of what admins did. Everything here needs a signed-in admin.
 * An admin sees everything except PINs, passwords, login codes, and what people said to each other in a voice message.
 */
import type mongoose from "mongoose";
import type { QueryFilter } from "mongoose";
import { z } from "zod";
import { AdminLog, File, Job, User, type AdminDoc, type AdminLogDoc, type JobDoc, type UserDoc } from "./db.ts";
import { adminFile, fileUrl, sendFile } from "./files.ts";
import * as admins from "./admins.ts";
import { says, t } from "./lang.ts";
import { contains, Look, meanings, ON_A_PAGE, pageOf, personWords, type Looked } from "./lists.ts";
import { letters, onThisComputer } from "./mail.ts";
import * as records from "./records.ts";
import { tooLate, Trouble } from "./trouble.ts";
import { allSamples, ban, forgetMe, hideSample, passTime, record, removeJobs, showSample, stopJob } from "./work.ts";
import type { AdminDid, AdminJob, AdminPerson, Contact, Overview, Page, People } from "../lib/admin-types.ts";
import { workerById as sampleById } from "../lib/people.ts";

const DAY = 86_400_000;
const nothing = () => new Trouble(404, "nothing", t("This is no longer here.", "এটা আর নেই।"));

const Reason = z.object({ reason: z.string().trim().min(3, says("Write the reason.", "কারণটা লিখুন।")).max(300) });

// People -------------------------------------------------------------------------------

const PEOPLE: Record<string, QueryFilter<UserDoc>> = {
  workers: { worker: { $ne: null } }, customers: { worker: null }, banned: { bannedAt: { $ne: null } }, unchecked: { checkedAt: null, bannedAt: null },
  sample: { _id: { $in: [] } }, // only sample workers, and they are not in the database
};
const WITH_SAMPLES = ["workers", "sample"]; // and when everyone is shown
async function seePeople(users: UserDoc[]): Promise<AdminPerson[]> {
  const ids = users.map((u) => u._id);
  const [calls, done, earned] = await Promise.all([
    Job.aggregate<{ _id: string; n: number }>([{ $match: { customerId: { $in: ids } } }, { $group: { _id: "$customerId", n: { $sum: 1 } } }]),
    record(ids),
    Job.aggregate<{ _id: string; n: number }>([{ $match: { workerId: { $in: ids }, status: "done" } }, { $group: { _id: "$workerId", n: { $sum: { $ifNull: ["$got", { $ifNull: ["$paid", 0] }] } } } }]),
  ]);
  const called = new Map(calls.map((c) => [c._id, c.n])), money = new Map(earned.map((c) => [c._id, c.n]));
  return users.map((u) => ({
    id: u._id, name: u.name, phone: u.phone, area: u.worker?.area ?? u.area, address: u.address, createdAt: u.createdAt.getTime(),
    banned: u.bannedAt ? { at: u.bannedAt.getTime(), reason: u.banReason ?? "" } : null, checked: Boolean(u.checkedAt), calls: called.get(u._id) ?? 0, sample: null,
    worker: u.worker && {
      trades: u.worker.trades, area: u.worker.area, fee: u.worker.fee, on: u.worker.on, look: u.worker.look, photo: fileUrl(u.worker.photoId),
      jobs: done.get(u._id)?.jobs ?? 0, happy: done.get(u._id)?.happy ?? 0, earned: money.get(u._id) ?? 0,
    },
  }));
}
type Sample = Awaited<ReturnType<typeof allSamples>>[number];
/** A sample worker has no number and never joined. How many jobs and happy customers is made up, and the same as people see on the site. */
const seeSample = (w: Sample): AdminPerson => ({
  id: w.id, name: w.name, phone: "", area: w.area, address: "", createdAt: 0, banned: null, checked: false, calls: 0, sample: { hidden: w.hidden },
  worker: { trades: [w.trade], area: w.area, fee: w.fee, on: true, look: w.look, photo: null, jobs: w.jobs, happy: w.happy, earned: 0 },
});
async function findSamples(q: string) {
  const words = meanings(q);
  return (await allSamples()).filter((w) => w.id === q || words.every((m) => m.has.test(w.name) || m.trades.includes(w.trade) || m.areas.includes(w.area)));
}
/** Real people first, the newest on top, and the sample workers after them. */
async function people({ q, show, page }: Looked): Promise<People> {
  const words = meanings(q).map(({ has, trades, areas }) => ({ $or: [{ name: has }, { "worker.trades": { $in: trades } }, { "worker.area": { $in: areas } }, { worker: null, area: { $in: areas } }] }));
  const filter: QueryFilter<UserDoc> = { $and: [PEOPLE[show] ?? {}, q ? { $or: [...personWords(q), { $and: words }] } : {}] };
  const [real, samples] = await Promise.all([User.countDocuments(filter), WITH_SAMPLES.includes(show) || !PEOPLE[show] ? findSamples(q) : []]);
  const total = real + samples.length, pages = Math.max(1, Math.ceil(total / ON_A_PAGE)), at = Math.min(page, pages), from = (at - 1) * ON_A_PAGE;
  const rows = from < real ? await User.find(filter).sort({ createdAt: -1, _id: 1 }).skip(from).limit(ON_A_PAGE).lean() : [];
  const items = [...(await seePeople(rows)), ...samples.slice(Math.max(0, from - real), Math.max(0, from + ON_A_PAGE - real)).map(seeSample)];
  return { items, total, page: at, pages, samples: samples.length };
}
async function changeSample(admin: AdminDoc, id: string, what: string) {
  const w = (await allSamples()).find((x) => x.id === id);
  if (!w) throw nothing();
  const hide = what === "hide";
  if (await (hide ? hideSample : showSample)(id)) await admins.note(admin, what, "sample", { id, name: w.name, about: w.trade });
  return { item: seeSample({ ...w, hidden: hide }) };
}
async function changePerson(admin: AdminDoc, id: string, what: string, body: unknown) {
  const u = await User.findById(id).lean();
  if (!u) throw nothing();
  const target = { id, name: u.name };
  if (what === "ban") {
    const { reason } = Reason.parse(body);
    if (!(await ban(u, reason))) throw tooLate(t(`${u.name} is already banned.`, `${u.name} আগে থেকেই আটকানো।`));
    await admins.note(admin, "ban", "person", target, reason);
  } else if (what === "unban") {
    if (!(await User.updateOne({ _id: id, bannedAt: { $ne: null } }, { $set: { bannedAt: null, banReason: "" } })).matchedCount) throw tooLate(t(`${u.name} is not banned.`, `${u.name} আটকানো নেই।`));
    await admins.note(admin, "unban", "person", target);
  } else if (what === "check" || what === "uncheck") {
    const yes = what === "check";
    const r = await User.updateOne({ _id: id, phone: u.phone, checkedAt: yes ? null : { $ne: null } }, { $set: { checkedAt: yes ? new Date() : null } });
    if (r.matchedCount) await admins.note(admin, what, "person", target);
  } else if (what === "delete") {
    await forgetMe(u);
    await admins.note(admin, "delete", "person", target);
    return { gone: true };
  } else throw nothing();
  return { item: (await seePeople([(await User.findById(id).lean()) ?? u]))[0] };
}

// Jobs ---------------------------------------------------------------------------------

const JOBS: Record<string, QueryFilter<JobDoc>> = {
  waiting: { status: "open" }, going: { status: "accepted" }, done: { status: "done" }, missed: { status: "missed" }, cancelled: { status: "cancelled" },
  unhappy: { mood: 1 }, sample: { sampleId: { $ne: null } },
};
async function seeJobs(jobs: JobDoc[]): Promise<AdminJob[]> {
  const ids = [...new Set(jobs.flatMap((j) => [j.customerId, j.workerId, j.askedId]).filter((x): x is string => Boolean(x)))];
  const [users, photos] = await Promise.all([User.find({ _id: { $in: ids } }, "name phone").lean(), File.find({ _id: { $in: jobs.map((j) => j.photoId).filter((x): x is string => Boolean(x)) } }, "_id").lean()]);
  const found = new Map(users.map((u) => [u._id, u])), kept = new Set(photos.map((f) => f._id)); // a job's photo deletes itself after 14 days
  return jobs.map((j) => {
    const c = found.get(j.customerId), w = j.workerId ?? j.askedId, s = sampleById(w), real = w ? found.get(w) : undefined;
    return {
      id: j._id, trade: j.trade, area: j.area, address: j.address, day: j.day, note: j.note, status: j.status, createdAt: j.createdAt.getTime(),
      customer: c ? { id: c._id, name: c.name, phone: c.phone } : null,
      worker: w ? { id: w, name: s?.name ?? real?.name ?? t("Deleted worker", "মুছে ফেলা মিস্ত্রি"), phone: real?.phone ?? null, sample: Boolean(s), yes: Boolean(j.workerId) } : null,
      fee: j.fee, paid: j.paid, got: j.got, mood: j.mood, voice: Boolean(j.voiceId), photo: j.photoId && kept.has(j.photoId) ? adminFile(j.photoId) : null, stopped: j.stopReason ?? null,
    };
  });
}
/** Jobs where the customer or the worker is the person who was typed. */
async function jobsOf(q: string): Promise<QueryFilter<JobDoc>[]> {
  const who = (await User.find({ $or: personWords(q) }, "_id").limit(500).lean()).map((u) => u._id);
  const samples = (await allSamples()).filter((w) => w.id === q || contains(q).test(w.name)).map((w) => w.id);
  return [{ customerName: contains(q) }, { customerId: { $in: who } }, { workerId: { $in: who } }, { askedId: { $in: who } }, { sampleId: { $in: samples } }];
}
async function jobs({ q, show, page }: Looked): Promise<Page<AdminJob>> {
  await passTime();
  const and: QueryFilter<JobDoc>[] = [JOBS[show] ?? {}];
  if (q) and.push({ $or: [{ _id: q }, { note: contains(q) }, ...(await jobsOf(q))] });
  const { rows, ...rest } = await pageOf(Job, { $and: and }, page);
  return { ...rest, items: await seeJobs(rows) };
}
async function changeJob(admin: AdminDoc, id: string, what: string, body: unknown) {
  const j = await Job.findById(id).lean();
  if (!j) throw nothing();
  const target = { id, name: j.customerName, about: j.trade };
  if (what === "stop") {
    const { reason } = Reason.parse(body);
    if (!(await stopJob(id, reason))) throw tooLate(t("The job is already finished or cancelled.", "কাজটা আগেই শেষ বা বাতিল হয়ে গেছে।"));
    await admins.note(admin, "stop", "job", target, reason);
  } else if (what === "delete") {
    if (!(await removeJobs([id]))) throw tooLate(t("The job is still under way. Stop it first.", "কাজটা এখনো চলছে। আগে বন্ধ করুন।"));
    await admins.note(admin, "delete", "job", target);
    return { gone: true };
  } else throw nothing();
  return { item: (await seeJobs([(await Job.findById(id).lean()) ?? j]))[0] };
}

// Who is in touch with whom ---------------------------------------------------------------

/**
 * People here do not write to each other. They meet through a booking: the customer asks a worker, may leave a voice message,
 * and once the worker says yes they have each other's number. So a customer and a worker with a job between them are in touch.
 */
type Pair = {
  _id: { c: string; w: string }; customerName: string; trade: JobDoc["trade"]; status: JobDoc["status"]; stopReason?: string | null;
  jobs: number; voices: number; first: Date; last: Date; yes: boolean; going: boolean; waiting: boolean;
};
const withWorker: QueryFilter<JobDoc> = { $or: [{ workerId: { $ne: null } }, { askedId: { $ne: null } }] };
const theWorker = { $ifNull: ["$workerId", "$askedId"] };
async function contacts({ q, show, page }: Looked, many = ON_A_PAGE): Promise<Page<Contact>> {
  await passTime();
  const samples = (await allSamples()).map((w) => w.id);
  const only = { now: { going: true }, waiting: { waiting: true }, shared: { yes: true, "_id.w": { $nin: samples } }, sample: { "_id.w": { $in: samples } } }[show] ?? {};
  const pairs = [
    { $match: { $and: [withWorker, ...(q ? [{ $or: await jobsOf(q) }] : [])] } }, { $sort: { createdAt: -1, _id: 1 } },
    { $group: {
      _id: { c: "$customerId", w: theWorker }, customerName: { $first: "$customerName" }, trade: { $first: "$trade" }, status: { $first: "$status" }, stopReason: { $first: "$stopReason" },
      jobs: { $sum: 1 }, voices: { $sum: { $cond: [{ $gt: ["$voiceId", null] }, 1, 0] } }, first: { $last: "$createdAt" }, last: { $first: "$createdAt" },
      yes: { $max: { $gt: ["$workerId", null] } }, going: { $max: { $eq: ["$status", "accepted"] } }, waiting: { $max: { $eq: ["$status", "open"] } },
    } }, { $match: only },
  ] as mongoose.PipelineStage[];
  const [{ n: total } = { n: 0 }] = await Job.aggregate<{ n: number }>([...pairs, { $count: "n" }]);
  const pages = Math.max(1, Math.ceil(total / many)), at = Math.min(page, pages);
  const rows = await Job.aggregate<Pair>([...pairs, { $sort: { last: -1, "_id.c": 1, "_id.w": 1 } }, { $skip: (at - 1) * many }, { $limit: many }]);
  const found = new Map((await User.find({ _id: { $in: rows.flatMap((r) => [r._id.c, r._id.w]) } }, "name phone bannedAt worker").lean()).map((u) => [u._id, u]));
  const items = rows.map((r): Contact => {
    const c = found.get(r._id.c), w = found.get(r._id.w), s = sampleById(r._id.w);
    return {
      id: `${r._id.c}-${r._id.w}`, trade: r.trade, status: r.status, stopped: r.stopReason ?? null, jobs: r.jobs, voices: r.voices, first: r.first.getTime(), last: r.last.getTime(), numbers: r.yes && !s,
      customer: { id: r._id.c, name: c?.name ?? r.customerName, phone: c?.phone ?? null, banned: Boolean(c?.bannedAt), look: null, photo: null },
      worker: { id: r._id.w, name: s?.name ?? w?.name ?? "", phone: w?.phone ?? null, banned: Boolean(w?.bannedAt), look: s?.look ?? w?.worker?.look ?? null, photo: fileUrl(w?.worker?.photoId ?? null), sample: Boolean(s) },
    };
  });
  return { items, total, page: at, pages };
}
/** The jobs between two people, the newest first. */
async function between(c: string, w: string) {
  await passTime();
  return { jobs: await seeJobs(await Job.find({ customerId: c, $or: [{ workerId: w }, { workerId: null, askedId: w }] }).sort({ createdAt: -1 }).limit(50).lean()) };
}

// The log and the first page ---------------------------------------------------------------

const did = (l: AdminLogDoc): AdminDid => ({ id: l._id, who: l.adminId ? l.adminName : "", action: l.action, kind: l.kind, target: l.targetName, about: l.about, count: l.count, reason: l.reason, at: l.createdAt.getTime() });
async function log({ page }: Looked): Promise<Page<AdminDid>> {
  const { rows, ...rest } = await pageOf(AdminLog, {}, page);
  return { ...rest, items: rows.map(did) };
}

/** Sample workers' jobs are left out of the figures, except where it says so. */
async function overview(): Promise<Overview> {
  await passTime();
  const week = { createdAt: { $gte: new Date(Date.now() - 7 * DAY) } }, real = { sampleId: null };
  const [n, m, newPeople, newJobs, newLog, samples, newContacts] = await Promise.all([
    Promise.all([{}, week, PEOPLE.workers, { "worker.on": true, bannedAt: null }, PEOPLE.unchecked, PEOPLE.banned].map((f) => User.countDocuments(f))),
    Promise.all([{ ...real, status: "done" }, { ...real, ...week, status: "done" }, { ...real, status: "open" }, { ...real, status: "accepted" }, { ...real, mood: 1 }, { ...real, ...week, status: "missed" }, { ...week, ...JOBS.sample }, { ...real, status: "missed" }, { ...real, status: "cancelled" }].map((f) => Job.countDocuments(f as QueryFilter<JobDoc>))),
    User.find().sort({ createdAt: -1 }).limit(5).lean(), Job.find().sort({ createdAt: -1 }).limit(5).lean(), AdminLog.find().sort({ createdAt: -1 }).limit(5).lean(), allSamples(), contacts(Look.parse({}), 5),
  ]);
  const [sum] = await Job.aggregate<{ money: number }>([{ $match: { ...real, status: "done" } }, { $group: { _id: null, money: { $sum: { $ifNull: ["$paid", { $ifNull: ["$got", 0] }] } } } }]);
  return {
    people: n[0], newPeople: n[1], workers: n[2], workersOn: n[3], samples: samples.filter((w) => !w.hidden).length, done: m[0], doneThisWeek: m[1], money: sum?.money ?? 0, waiting: m[2], going: m[3], missed: m[7], cancelled: m[8],
    look: { unchecked: n[4], banned: n[5], unhappy: m[4], missed: m[5], sample: m[6] },
    newest: { people: await seePeople(newPeople), jobs: await seeJobs(newJobs), contacts: newContacts.items, log: newLog.map(did) },
  };
}

// Every address under /api/admin --------------------------------------------------------------

export type Answer = { body: unknown; cookie?: string } | Response;
export async function answerAdmin(r: Request, path: string, ip: string, readBody: () => Promise<unknown>): Promise<Answer> {
  const at = `${r.method} ${path}`;
  const inside = async (a: AdminDoc): Promise<Answer> => ({ body: { me: admins.adminView(a) }, cookie: await admins.stayAdmin(r, a._id) });
  switch (at) {
    case "GET door": { const who = await admins.whichAdmin(r); return { body: { ...admins.door(), me: who && admins.adminView(who.admin) } }; }
    case "POST login": return inside(await admins.enterAdmin(await readBody(), ip));
    case "POST demo": return inside(await admins.enterDemo());
    case "POST signup": return { body: await admins.signUp(await readBody(), ip) };
    case "POST signup/code": { const { status, owner } = await admins.enterCode(await readBody(), ip); return owner ? inside(owner) : { body: { status } }; }
    case "POST request": return { body: await admins.seeRequest(await readBody(), ip) };
    case "POST request/decide": return { body: await admins.decide(await readBody(), ip) };
    case "POST forgot": await admins.forgotPassword(await readBody(), ip); return { body: { ok: true } };
    case "POST password": return inside(await admins.newPassword(await readBody(), ip));
    case "GET letters": if (!onThisComputer()) throw nothing(); return { body: { letters: letters() } };
    case "DELETE login": return { body: { me: null }, cookie: await admins.leaveAdmin(r) };
  }

  const who = await admins.whichAdmin(r);
  if (!who) throw new Trouble(401, "admin_only", t("Log in first.", "আগে লগ ইন করুন।"));
  const { admin, session } = who;
  const look = () => Look.parse(Object.fromEntries(new URL(r.url).searchParams));
  switch (at) {
    case "GET overview": return { body: await overview() };
    case "GET people": return { body: await people(look()) };
    case "GET jobs": return { body: await jobs(look()) };
    case "GET contacts": return { body: await contacts(look()) };
    case "GET log": return { body: await log(look()) };
    case "GET records": return { body: await records.shelves() };
    case "PUT me": return { body: { me: admins.adminView(await admins.changeMe(admin, await readBody())) } };
    case "POST me/password": await admins.changePassword(admin, session, await readBody()); return { body: { ok: true } };
  }
  const [, list, id, what] = path.match(/^(people|jobs)\/([0-9a-f]{24})\/(\w+)$/) ?? [];
  if (list && r.method === "POST") return { body: await (list === "people" ? changePerson : changeJob)(admin, id, what, await readBody()) };
  const [, sample, how] = path.match(/^people\/([a-z0-9-]{1,60})\/(hide|show)$/) ?? [];
  if (sample && r.method === "POST") return { body: await changeSample(admin, sample, how) };
  const [, c, w] = path.match(/^contacts\/([0-9a-f]{24})-([a-z0-9-]{1,60})$/) ?? [];
  if (c && r.method === "GET") return { body: await between(c, w) };
  const shelf = path.match(/^records\/(\w+)$/)?.[1];
  if (shelf && r.method === "GET") return { body: await records.see(shelf, look(), admin, session) };
  if (shelf && r.method === "POST") return { body: { deleted: await records.remove(shelf, await readBody(), admin, session) } };
  const photo = path.match(/^files\/([0-9a-f]{24})$/)?.[1];
  const f = photo && r.method === "GET" && (await File.findOne({ _id: photo, type: /^image\// }).lean()); // never a voice message
  if (f) return sendFile(f, r.headers.get("range"));
  throw nothing();
}
