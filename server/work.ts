/** Workers and jobs: who is free, who said yes, and what each person is allowed to see. */
import type { QueryFilter } from "mongoose";
import { z } from "zod";
import { File, HiddenSample, isDuplicate, Job, newId, Session, User, type JobDoc, type UserDoc } from "./db.ts";
import { fileUrl, keepPhoto, keepVoice } from "./files.ts";
import { limit } from "./login.ts";
import { badInput, tooLate, Trouble } from "./trouble.ts";
import { AREAS } from "../lib/areas.ts";
import { findWorkers as sampleWorkers, workerById as sampleById, WORKERS as SAMPLES } from "../lib/people.ts";
import { tradeById, TRADES, type TradeId } from "../lib/trades.ts";
import type { Day, Job as JobView, JobWorker, Me, Offer, Worker } from "../lib/types.ts";
import { firstName } from "../lib/words.ts";

const HOUR = 3_600_000, DAY = 24 * HOUR;
/** Sample workers fill the places where no real worker has joined yet. Set SAMPLE_WORKERS=false to hide them. */
const samplesOn = () => process.env.SAMPLE_WORKERS !== "false";
const SAMPLE_THINKS = 6000;

// Time ------------------------------------------------------------------------

/** Which day it is in Bangladesh, as a counted number. */
const dhakaDay = (ms: number) => Math.floor((ms + 6 * HOUR) / DAY);
const dayEnds = (day: number) => (day + 1) * DAY - 6 * HOUR;
/** How long a request waits for a yes. */
export function waitsUntil(day: Day, now = Date.now()) {
  if (day === "tomorrow") return new Date(dayEnds(dhakaDay(now) + 1));
  return new Date(day === "today" ? Math.max(dayEnds(dhakaDay(now)), now + 3 * HOUR) : now + 3 * HOUR);
}
/** What was "tomorrow" when the customer asked is "today" the next morning. */
const dayNow = (j: JobDoc): Day => (j.day === "tomorrow" && dhakaDay(Date.now()) > dhakaDay(j.createdAt.getTime()) ? "today" : j.day);

// Finding workers ---------------------------------------------------------------

const TradeInput = z.enum(TRADES.map((t) => t.id) as [TradeId, ...TradeId[]]);
const AreaInput = z.enum(AREAS.map((a) => a.id) as [string, ...string[]]);

/** Sample workers an admin has taken off the site. */
const hiddenSamples = async () => new Set(await HiddenSample.distinct("_id"));
async function sampleList(trade: TradeId, area: string, connected = true): Promise<Worker[]> {
  if (!samplesOn()) return [];
  const hidden = connected ? await hiddenSamples() : new Set<string>();
  return sampleWorkers(trade, area).filter((w) => !hidden.has(w.id)).map((w) => ({ ...w, photo: null, sample: true }));
}

/** Working today, does this work, in this area. */
const fits = (trade: TradeId, area: string) => ({ bannedAt: null, "worker.on": true, "worker.area": area, "worker.trades": trade });
const busyOnes = async (ids: string[]) => new Set(await Job.distinct("holder", { holder: { $in: ids } }));

export async function record(ids: string[]) {
  const rows = await Job.aggregate<{ _id: string; jobs: number; happy: number }>([
    { $match: { workerId: { $in: ids }, status: "done" } },
    { $group: { _id: "$workerId", jobs: { $sum: 1 }, happy: { $sum: { $cond: [{ $eq: ["$mood", 3] }, 1, 0] } } } },
  ]);
  return new Map(rows.map((r) => [r._id, r]));
}
const asWorker = (u: UserDoc, trade: TradeId, r?: { jobs: number; happy: number }): Worker => ({
  id: u._id, name: u.name, trade, area: u.worker!.area, fee: u.worker!.fee, happy: r?.happy ?? 0, jobs: r?.jobs ?? 0,
  look: u.worker!.look, photo: fileUrl(u.worker!.photoId), sample: false,
});

/** Real workers who can come now, the ones who made most people happy first. Samples only when there is nobody real. */
export async function listWorkers(trade: unknown, area: unknown, connected: boolean): Promise<Worker[]> {
  const t = TradeInput.parse(trade), a = AreaInput.parse(area);
  if (!connected) return sampleList(t, a, false);
  const found = await User.find(fits(t, a)).sort({ createdAt: 1 }).limit(100).lean();
  const ids = found.map((u) => u._id);
  const [busy, done] = await Promise.all([busyOnes(ids), record(ids)]);
  const list = found.filter((u) => !busy.has(u._id)).map((u) => asWorker(u, t, done.get(u._id)));
  return list.length ? list.sort((x, y) => y.happy - x.happy || y.jobs - x.jobs) : sampleList(t, a);
}
/** One worker, for the page where a customer calls them. */
export async function oneWorker(id: string | undefined, trade: TradeId): Promise<Worker | null> {
  if (!id) return null;
  const s = sampleById(id);
  if (s) return samplesOn() && s.trade === trade && !(await HiddenSample.exists({ _id: s.id })) ? { ...s, photo: null, sample: true } : null;
  const u = await User.findOne({ _id: String(id), "worker.trades": trade, bannedAt: null }).lean();
  return u ? asWorker(u, trade, (await record([u._id])).get(u._id)) : null;
}

// The worker's own card -----------------------------------------------------------

const WorkerInput = z.object({
  trades: z.array(TradeInput).min(1).max(3), area: AreaInput, fee: z.number().int().min(50).max(5000),
  look: z.number().int().min(0).max(1999), name: z.string().trim().min(2, "আপনার নাম দিন।").max(60), photo: z.string().max(900_000).nullable(),
});
export async function becomeWorker(user: UserDoc, input: unknown) {
  const w = WorkerInput.parse(input);
  const old = user.worker?.photoId ?? null;
  let photoId = old;
  if (w.photo !== fileUrl(old)) {
    if (w.photo) await limit("photo", user._id, 20, DAY);
    photoId = await keepPhoto(user._id, null, w.photo);
  }
  await User.updateOne({ _id: user._id }, {
    $set: { name: w.name, area: w.area, worker: { trades: [...new Set(w.trades)], area: w.area, fee: w.fee, look: w.look, photoId, on: true } },
  });
  if (old && old !== photoId) await File.deleteOne({ _id: old });
}
export async function switchWork(user: UserDoc, input: unknown) {
  const { on } = z.object({ on: z.boolean() }).parse(input);
  if (!(await User.updateOne({ _id: user._id, worker: { $ne: null } }, { $set: { "worker.on": on } })).matchedCount) throw notWorker();
}
const notWorker = () => new Trouble(403, "not_worker", "কাজ পেতে আগে নাম লিখান।");

// What the customer does ------------------------------------------------------------

const JobInput = z.object({
  trade: TradeInput, area: AreaInput, address: z.string().trim().min(3, "বাসার ঠিকানা দিন।").max(160), day: z.enum(["now", "today", "tomorrow"]),
  note: z.string().trim().max(300), voice: z.string().max(1_800_000).nullable(), photo: z.string().max(900_000).nullable(), askedId: z.string().max(60).nullable(),
});
export async function makeJob(user: UserDoc, input: unknown): Promise<string> {
  const j = JobInput.parse(input);
  let { area } = j, sampleId: string | null = null, fee: number | null = null;
  if (j.askedId) {
    const w = await oneWorker(j.askedId, j.trade);
    if (!w) throw tooLate("এই মিস্ত্রি এখন আর নেই। অন্য কাউকে ডাকুন।");
    if (w.id === user._id) throw badInput("নিজেকে ডাকা যায় না। অন্য কাউকে ডাকুন।");
    if (w.sample) sampleId = w.id;
    else if (!(await User.exists({ _id: w.id, "worker.on": true })) || (await busyOnes([w.id])).size)
      throw tooLate(`${firstName(w.name)} এখন আসতে পারবেন না। অন্য কাউকে ডাকুন।`);
    ({ area, fee } = w);
  } else if (!(await User.exists({ ...fits(j.trade, area), _id: { $ne: user._id } }))) {
    const [s] = await sampleList(j.trade, area);
    if (!s) throw tooLate("এই এলাকায় এখনো কেউ নাম লেখাননি। অন্য এলাকা দেখুন।");
    sampleId = s.id; fee = s.fee;
  }
  await limit("job", user._id, 20, DAY, "আজ অনেকবার ডাকা হয়েছে। কালকে আবার ডাকুন।");
  const _id = newId();
  const [voiceId, photoId] = await Promise.all([keepVoice(user._id, _id, j.voice), keepPhoto(user._id, _id, j.photo)]);
  await Job.create({
    _id, customerId: user._id, customerName: user.name, trade: j.trade, area, address: j.address, day: j.day, note: j.note,
    voiceId, photoId, askedId: j.askedId, sampleId, fee, openUntil: waitsUntil(j.day),
  });
  await User.updateOne({ _id: user._id }, { $set: { area, address: j.address } });
  return _id;
}

export async function cancelJob(user: UserDoc, id: string) {
  const mine = { _id: id, customerId: user._id };
  const done = await Job.updateOne({ ...mine, status: "open" }, { $set: { status: "cancelled" } });
  if (done.matchedCount) return;
  // Somebody has said yes. Remember to tell them, so they do not go there for nothing.
  const late = await Job.updateOne({ ...mine, status: "accepted" },
    [{ $set: { status: "cancelled", tellWorker: { $ifNull: ["$holder", null] } } }, { $unset: "holder" }], { updatePipeline: true });
  if (!late.matchedCount) throw tooLate("এই কাজ আর বাতিল করা যাবে না।");
}
const Money = z.object({ money: z.number().int().min(1).max(200_000) });
export async function finishJob(user: UserDoc, id: string, input: unknown) {
  const { money } = Money.parse(input);
  const r = await Job.updateOne(
    { _id: id, customerId: user._id, $or: [{ status: "accepted" }, { status: "done", paid: null }] },
    { $set: { status: "done", paid: money }, $unset: { holder: 1 } });
  if (!r.matchedCount) throw tooLate("এই কাজের হিসাব আগেই হয়ে গেছে।");
}
export async function rateJob(user: UserDoc, id: string, input: unknown) {
  const { mood } = z.object({ mood: z.union([z.literal(1), z.literal(2), z.literal(3)]) }).parse(input);
  const r = await Job.updateOne({ _id: id, customerId: user._id, status: "done", mood: null }, { $set: { mood } });
  if (!r.matchedCount) throw tooLate("এই কাজের মতামত আগেই দেওয়া হয়েছে।");
}

// What the worker does -----------------------------------------------------------------

/** Requests this worker may say yes to. */
const offersFor = (u: UserDoc): QueryFilter<JobDoc> => ({
  status: "open", openUntil: { $gt: new Date() }, sampleId: null, customerId: { $ne: u._id }, refusedBy: { $ne: u._id },
  $or: [{ askedId: u._id }, { askedId: null, area: u.worker!.area, trade: { $in: u.worker!.trades } }],
});
export async function takeOffer(user: UserDoc, id: string) {
  if (!user.worker) throw notWorker();
  if (!user.worker.on) throw tooLate("আজ আপনার ছুটি। কাজ নিতে আগে ছুটি বন্ধ করুন।");
  let r;
  try {
    r = await Job.updateOne({ ...offersFor(user), _id: id },
      [{ $set: { status: "accepted", workerId: user._id, holder: user._id, fee: { $ifNull: ["$fee", user.worker.fee] } } }], { updatePipeline: true });
  } catch (e) { if (isDuplicate(e)) throw tooLate("আগে হাতের কাজটা শেষ করুন।"); throw e; }
  if (!r.matchedCount) throw tooLate("কাজটা আর নেই। অন্য কেউ নিয়েছেন, অথবা ক্রেতা বাতিল করেছেন।");
  // Others who want this worker right now should not keep waiting.
  await Job.updateMany({ askedId: user._id, status: "open", day: "now" }, { $set: { status: "missed" } });
}
/** When nobody is left who could say yes, the customer is told instead of being left to wait. */
async function giveUpIfNobodyLeft(id: string) {
  const j = await Job.findOne({ _id: id, status: "open", askedId: null }).lean();
  if (j && !(await User.exists({ ...fits(j.trade, j.area), _id: { $nin: [...j.refusedBy, j.customerId] } })))
    await Job.updateOne({ _id: id, status: "open" }, { $set: { status: "missed" } });
}
export async function refuseOffer(user: UserDoc, id: string) {
  const asked = await Job.updateOne({ _id: id, askedId: user._id, status: "open" }, { $set: { status: "missed" } });
  if (asked.matchedCount) return;
  await Job.updateOne({ _id: id, askedId: null, status: "open" }, { $addToSet: { refusedBy: user._id } });
  await giveUpIfNobodyLeft(id);
}
export async function finishWork(user: UserDoc, id: string, input: unknown) {
  const { money } = Money.parse(input);
  const r = await Job.updateOne(
    { _id: id, workerId: user._id, $or: [{ status: "accepted" }, { status: "done", got: null }] },
    { $set: { status: "done", got: money }, $unset: { holder: 1 } });
  if (!r.matchedCount) throw tooLate("এই কাজের হিসাব আগেই হয়ে গেছে।");
}
export async function giveBackWork(user: UserDoc, id: string) {
  const mine: QueryFilter<JobDoc> = { _id: id, holder: user._id, status: "accepted" };
  const asked = await Job.updateOne({ ...mine, askedId: user._id }, { $set: { status: "missed", workerId: null }, $unset: { holder: 1 } });
  if (asked.matchedCount) return;
  const j = await Job.findOne(mine).lean();
  if (!j) throw tooLate("কাজটা আর আপনার কাছে নেই।");
  await Job.updateOne(mine, { $set: { status: "open", workerId: null, fee: null, day: dayNow(j), openUntil: waitsUntil(dayNow(j)) }, $unset: { holder: 1 }, $addToSet: { refusedBy: user._id } });
  await giveUpIfNobodyLeft(id);
}
export const sawCallOff = (user: UserDoc, id: string) => Job.updateOne({ _id: id, tellWorker: user._id }, { $set: { tellWorker: null } });

// What each person sees -------------------------------------------------------------------

/** What happens by itself as time passes. It is worked out when somebody looks. */
export async function passTime(whose: QueryFilter<JobDoc> = {}) {
  const now = Date.now(), waiting: QueryFilter<JobDoc> = { ...whose, status: "open" };
  await Promise.all([
    Job.updateMany({ ...waiting, openUntil: { $lte: new Date(now) } }, { $set: { status: "missed" } }),
    // A sample worker says yes a few seconds after being called.
    Job.updateMany({ ...waiting, sampleId: { $ne: null }, createdAt: { $lte: new Date(now - SAMPLE_THINKS) } },
      [{ $set: { status: "accepted", workerId: "$sampleId" } }], { updatePipeline: true }),
  ]);
}

export async function seeMe(u: UserDoc): Promise<Me> {
  await passTime({ customerId: u._id });
  const [jobs, worker] = await Promise.all([Job.find({ customerId: u._id }).sort({ createdAt: -1 }).limit(30).lean(), u.worker ? seeWork(u) : null]);
  const ids = [...new Set(jobs.flatMap((j) => [j.askedId, j.workerId]).filter((x): x is string => Boolean(x) && !sampleById(x)))];
  const [found, hidden] = await Promise.all([User.find({ _id: { $in: ids } }).lean(), hiddenSamples()]);
  const people = new Map(found.map((p) => [p._id, p]));
  const card = (id: string | null, phoneToo: boolean): JobWorker | null => {
    if (!id) return null;
    const s = sampleById(id);
    if (s) return { id, name: s.name, look: s.look, photo: null, sample: true, phone: null, gone: hidden.has(id) };
    const p = people.get(id);
    if (!p?.worker) return { id, name: "মিস্ত্রি", look: 2, photo: null, sample: false, phone: null, gone: true };
    return { id, name: p.name, look: p.worker.look, photo: fileUrl(p.worker.photoId), sample: false, phone: phoneToo ? p.phone : null, gone: Boolean(p.bannedAt) };
  };
  return {
    name: u.name, phone: u.phone, area: u.area, address: u.address, worker,
    jobs: jobs.map((j): JobView => ({
      id: j._id, trade: j.trade, area: j.area, address: j.address, day: dayNow(j), note: j.note, voice: fileUrl(j.voiceId), photo: fileUrl(j.photoId),
      asked: card(j.askedId, false), worker: card(j.workerId, j.status === "accepted"),
      fee: j.fee, status: j.status, paid: j.paid ?? j.got, mood: j.mood, stopped: j.stopReason ?? null, createdAt: j.createdAt.getTime(),
    })),
  };
}

async function seeWork(u: UserDoc): Promise<Me["worker"]> {
  const w = u.worker!;
  const [active, off, [sum]] = await Promise.all([
    Job.findOne({ holder: u._id }).lean(),
    Job.findOne({ tellWorker: u._id }).lean(),
    Job.aggregate<{ jobs: number; earned: number }>([
      { $match: { workerId: u._id, status: "done" } },
      { $group: { _id: null, jobs: { $sum: 1 }, earned: { $sum: { $ifNull: ["$got", { $ifNull: ["$paid", 0] }] } } } },
    ]),
  ]);
  const offers = active || !w.on ? [] : await Job.find(offersFor(u)).sort({ createdAt: 1 }).limit(20).lean();
  const customer = active && (await User.findById(active.customerId).lean());
  const offer = (j: JobDoc): Offer => ({
    id: j._id, trade: j.trade, area: j.area, note: j.note, voice: fileUrl(j.voiceId), photo: fileUrl(j.photoId),
    name: j.customerName || "ক্রেতা", day: dayNow(j), fee: j.fee ?? w.fee, forMe: j.askedId === u._id, address: null, phone: null,
  });
  return {
    trades: w.trades, area: w.area, fee: w.fee, photo: fileUrl(w.photoId), look: w.look, on: w.on,
    offers: offers.map(offer).sort((a, b) => Number(b.forMe) - Number(a.forMe)),
    active: active && { ...offer(active), address: active.address, phone: customer?.phone ?? null },
    jobsDone: sum?.jobs ?? 0, earned: sum?.earned ?? 0, calledOff: off && { id: off._id, name: off.customerName || "ক্রেতা", stopped: Boolean(off.stopReason) },
  };
}

/** A worker's own photo is for everyone. What a customer sends is only for them and for the workers they are asking. */
export async function maySee(jobId: string | null, u: UserDoc | null) {
  if (!jobId) return true;
  if (!u) return false;
  const who: object[] = [{ customerId: u._id }, { workerId: u._id }];
  if (u.worker) who.push(offersFor(u));
  return Boolean(await Job.exists({ $and: [{ _id: jobId }, { $or: who }] }));
}

/** Ends everything this person has under way, and tells the people on the other side. */
async function leaveJobs(u: UserDoc) {
  const held = await Job.findOne({ holder: u._id }).lean();
  if (held) await giveBackWork(u, held._id).catch((e) => { if (!(e instanceof Trouble)) throw e; }); // it may have ended this very moment
  await Promise.all([
    Job.updateMany({ askedId: u._id, status: "open" }, { $set: { status: "missed" } }),
    Job.updateMany({ customerId: u._id, status: { $in: ["open", "accepted"] } },
      [{ $set: { status: "cancelled", tellWorker: { $ifNull: ["$holder", null] } } }, { $unset: "holder" }], { updatePipeline: true }),
  ]);
}

/** Removes the person and everything they wrote. Finished jobs stay as bare numbers, so workers keep their record. */
export async function forgetMe(u: UserDoc) {
  await User.deleteOne({ _id: u._id });
  await leaveJobs(u);
  await Promise.all([
    Session.deleteMany({ userId: u._id }),
    File.deleteMany({ ownerId: u._id }),
    Job.updateMany({ customerId: u._id }, { $set: { customerName: "", address: "", note: "", voiceId: null, photoId: null } }),
  ]);
}

// What an admin can do about it --------------------------------------------------------------

/** Shuts somebody out: signed out everywhere, not shown to customers, and off every job. False when they already were. */
export async function ban(u: UserDoc, reason: string) {
  const r = await User.updateOne({ _id: u._id, bannedAt: null }, { $set: { bannedAt: new Date(), banReason: reason } });
  if (!r.matchedCount) return false;
  await Session.deleteMany({ userId: u._id });
  await leaveJobs(u);
  return true;
}
/** Every sample worker the site may show, the hidden ones first so they are easy to bring back. */
export async function allSamples() {
  if (!samplesOn()) return [];
  const hidden = await hiddenSamples();
  return SAMPLES.map((w) => ({ ...w, hidden: hidden.has(w.id) })).sort((a, b) => Number(b.hidden) - Number(a.hidden));
}
/** Takes a sample worker off the site. Whoever has called them is told that nobody is coming. False when it was already done. */
export async function hideSample(id: string) {
  try { await HiddenSample.create({ _id: id }); } catch (e) { if (isDuplicate(e)) return false; throw e; }
  await Job.updateMany({ sampleId: id, status: { $in: ["open", "accepted"] } }, { $set: { status: "missed", workerId: null } });
  return true;
}
export const showSample = async (id: string) => (await HiddenSample.deleteOne({ _id: id })).deletedCount > 0;
/** Ends a job that is under way. Both people are told, the customer also why. */
export async function stopJob(id: string, reason: string) {
  // $literal, so a reason that begins with $ is not taken for the name of a field.
  const r = await Job.updateOne({ _id: id, status: { $in: ["open", "accepted"] } },
    [{ $set: { status: "cancelled", stopReason: { $literal: reason }, tellWorker: { $ifNull: ["$holder", null] } } }, { $unset: "holder" }], { updatePipeline: true });
  return r.matchedCount > 0;
}
/** Removes jobs with their photos and voice messages. One that is under way stays: it has to be stopped first. */
export async function removeJobs(ids: string[]) {
  const over = (await Job.find({ _id: { $in: ids }, status: { $nin: ["open", "accepted"] } }, "_id").lean()).map((j) => j._id);
  await Promise.all([Job.deleteMany({ _id: { $in: over } }), File.deleteMany({ jobId: { $in: over } })]);
  return over.length;
}
