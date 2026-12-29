/**
 * The admin's view of the database: every kind of thing in it, already in words, and what goes with it when it is deleted.
 * Only what is written out here is ever shown. Never add a PIN, a password, the _id of a sign-in or of an emailed link,
 * or what somebody said in a voice message.
 * Not listed at all: the limits on trying (they hold internet addresses), the log, which nobody can delete,
 * and which sample workers are hidden, which is changed on the People page.
 */
import mongoose, { type Model, type QueryFilter } from "mongoose";
import { z } from "zod";
import { Admin, AdminLink, AdminSession, File, Job, Session, User, type AdminDoc, type AdminLinkDoc, type AdminSessionDoc, type FileDoc, type JobDoc, type SessionDoc, type UserDoc } from "./db.ts";
import { note, removeAdmins } from "./admins.ts";
import { contains, pageOf, personWords, type Looked } from "./lists.ts";
import { adminFile } from "./files.ts";
import { t, words } from "./lang.ts";
import { sha } from "./login.ts";
import { owner } from "./mail.ts";
import { badInput, Trouble } from "./trouble.ts";
import { forgetMe, passTime, removeJobs } from "./work.ts";
import type { Row, Rows, Shelves } from "../lib/admin-types.ts";
import { workerById as sampleById } from "../lib/people.ts";
import { toEnDigits } from "../lib/phone.ts";
import type { Words } from "../lib/admin-words.ts";

type Lines = [string, string | null | undefined | false][];
type Names = (id: string | null | undefined) => string;
type Kind<T> = {
  model: Model<T>; fields: string; sort?: string;
  /** What is in there but never shown. */
  hidden: () => string[];
  search: (q: string, who: () => Promise<string[]>) => object[] | Promise<object[]>;
  /** Whose names are needed. */
  people?: (row: T) => (string | null)[];
  row: (row: T, name: Names, w: Words) => { title: string; lines: Lines; photo?: string };
  /** Which ones may be deleted, and why the others may not. */
  free?: (me: AdminDoc, session: string) => QueryFilter<T>; why?: () => string;
  /** The _id is itself a secret, so the screen gets another one. */
  secret?: boolean;
  remove?: (ids: string[]) => Promise<unknown>;
};
const kind = <T,>(k: Kind<T>) => k as unknown as Kind<{ _id: string }>;

const KINDS: Record<string, Kind<{ _id: string }>> = {
  people: kind<UserDoc>({
    model: User, fields: "name phone area address worker createdAt bannedAt banReason checkedAt", hidden: () => [t("the secret PIN", "গোপন পিন")], search: personWords,
    row: (u, _, w) => ({
      title: u.name, lines: [
        [t("Number", "নম্বর"), w.phone(u.phone)], [t("Area", "এলাকা"), w.area(u.worker?.area ?? u.area)], [t("Home address", "বাসার ঠিকানা"), u.address], [t("Work", "কাজ"), u.worker?.trades.map(w.trade).join(", ")],
        [t("Visit fee", "আসার খরচ"), u.worker && w.taka(u.worker.fee)], [t("Today", "আজ"), u.worker && (u.worker.on ? t("Working", "কাজে আছেন") : t("Day off", "ছুটিতে"))], [t("Number checked", "নম্বর যাচাই"), u.checkedAt && w.when(u.checkedAt)],
        [t("Banned", "আটকানো"), u.bannedAt && `${w.when(u.bannedAt)}, ${w.reason(u.banReason ?? "")}`], [t("Joined", "যোগ দিয়েছেন"), w.when(u.createdAt)],
      ],
    }),
    remove: async (ids) => { for (const u of await User.find({ _id: { $in: ids } }).lean()) await forgetMe(u); },
  }),
  jobs: kind<JobDoc>({
    model: Job, fields: "customerId customerName trade area address day note voiceId photoId askedId sampleId workerId fee status paid got mood stopReason createdAt", hidden: () => [t("what was said in a voice message", "মুখের কথায় যা বলা হয়েছে")],
    search: async (q, who) => { const ids = await who(); return [{ _id: q }, { note: contains(q) }, { customerName: contains(q) }, { customerId: { $in: ids } }, { workerId: { $in: ids } }]; },
    people: (j) => [j.workerId ?? j.askedId],
    row: (j, name, w) => ({
      title: w.job(j.trade, j.customerName), lines: [
        [t("Status", "অবস্থা"), w.status(j.status)], [t("Reason", "কারণ"), j.stopReason && w.reason(j.stopReason)], [t("Area", "এলাকা"), w.area(j.area)], [t("Home address", "বাসার ঠিকানা"), j.address], [t("When", "কবে"), w.day(j.day)], [t("Problem", "সমস্যা"), j.note], [t("Attached", "সাথে আছে"), [j.voiceId && t("Voice message", "মুখের কথা"), j.photoId && t("Photo", "ছবি")].filter(Boolean).join(", ")],
        [t("Worker", "মিস্ত্রি"), (j.workerId ?? j.askedId) && name(j.workerId ?? j.askedId)], [t("Visit fee", "আসার খরচ"), j.fee !== null && w.taka(j.fee)], [t("Customer paid", "ক্রেতা দিয়েছেন"), j.paid !== null && w.taka(j.paid)], [t("Worker got", "মিস্ত্রি পেয়েছেন"), j.got !== null && w.taka(j.got)],
        [t("Rating", "মতামত"), j.mood && w.mood(j.mood)], [t("Booked", "ডেকেছেন"), w.when(j.createdAt)],
      ],
    }),
    free: () => ({ status: { $nin: ["open", "accepted"] } }), why: () => t("This job is under way. Stop it from the “Jobs” page first.", "কাজটা চলছে। আগে “কাজ” পাতা থেকে বন্ধ করুন।"), remove: removeJobs,
  }),
  files: kind<FileDoc>({
    model: File, fields: "ownerId jobId type expiresAt forAdmins", sort: "_id", hidden: () => [t("what was said in a voice message", "মুখের কথায় যা বলা হয়েছে")], search: async (q, who) => [{ _id: q }, { ownerId: { $in: await who() } }], people: (f) => [f.ownerId],
    row: (f, name, w) => ({
      photo: f.type.startsWith("image/") ? adminFile(f._id) : undefined, title: f.type.startsWith("audio") ? t("Voice message", "মুখের কথা") : t("Photo", "ছবি"),
      lines: [[t("Whose", "কার"), name(f.ownerId)], [t("Where", "কোথায়"), f.jobId ? t("With a job", "একটা কাজের সাথে") : f.forAdmins ? t("An admin’s own photo", "অ্যাডমিনের নিজের ছবি") : t("A worker’s own photo", "মিস্ত্রির নিজের ছবি")], [t("Deletes itself on", "নিজে মুছে যাবে"), f.expiresAt && w.when(f.expiresAt)]],
    }),
    remove: async (ids) => {
      const off = { $in: ids };
      await File.deleteMany({ _id: off });
      await Promise.all([Job.updateMany({ voiceId: off }, { $set: { voiceId: null } }), Job.updateMany({ photoId: off }, { $set: { photoId: null } }),
        User.updateMany({ "worker.photoId": off }, { $set: { "worker.photoId": null } }), Admin.updateMany({ photoId: off }, { $set: { photoId: null } })]);
    },
  }),
  signins: kind<SessionDoc>({
    model: Session, fields: "userId expiresAt", sort: "expiresAt", secret: true, hidden: () => [t("the secret login code", "ঢোকার গোপন কোড")], search: async (_, who) => [{ userId: { $in: await who() } }], people: (s) => [s.userId],
    row: (s, name, w) => ({ title: name(s.userId), lines: [[t("Expires", "মেয়াদ শেষ"), w.when(s.expiresAt)]] }),
  }),
  admins: kind<AdminDoc>({
    model: Admin, fields: "name email status role phone createdAt lastSeen", hidden: () => [t("the password", "পাসওয়ার্ড")], search: (q) => [{ _id: q }, { name: contains(q) }, { email: contains(q) }],
    row: (a, _, w) => ({
      title: a.name, lines: [[t("Email", "ইমেইল"), a.email], [t("Status", "অবস্থা"), { pending: t("Waiting for approval", "অনুমোদনের অপেক্ষায়"), approved: t("Approved", "অনুমোদিত"), rejected: t("Refused", "ফিরিয়ে দেওয়া হয়েছে") }[a.status]], [t("Role", "দায়িত্ব"), a.role], [t("Number", "নম্বর"), a.phone], [t("Last seen", "শেষ দেখা গেছে"), a.lastSeen && w.when(a.lastSeen)], [t("Joined", "নাম লিখিয়েছেন"), w.when(a.createdAt)]],
    }),
    free: (me) => ({ _id: { $ne: me._id }, email: { $ne: owner() } }), why: () => t("Your own account and the owner’s account cannot be deleted.", "নিজের অ্যাকাউন্ট আর মালিকের অ্যাকাউন্ট মোছা যায় না।"), remove: removeAdmins,
  }),
  adminins: kind<AdminSessionDoc>({
    model: AdminSession, fields: "adminId createdAt expiresAt", secret: true, hidden: () => [t("the secret login code", "ঢোকার গোপন কোড")], search: async (_, who) => [{ adminId: { $in: await who() } }], people: (s) => [s.adminId],
    row: (s, name, w) => ({ title: name(s.adminId), lines: [[t("Logged in", "লগ ইন করেছেন"), w.when(s.createdAt)], [t("Expires", "মেয়াদ শেষ"), w.when(s.expiresAt)]] }),
    free: (_, session) => ({ _id: { $ne: session } }), why: () => t("You are logged in with this one right now.", "এখন এটা দিয়েই আপনি ঢুকে আছেন।"),
  }),
  links: kind<AdminLinkDoc>({
    model: AdminLink, fields: "kind adminId expiresAt", sort: "expiresAt", secret: true, hidden: () => [t("the link itself", "লিংকটা নিজে")], search: async (_, who) => [{ adminId: { $in: await who() } }], people: (l) => [l.adminId],
    row: (l, name, w) => ({ title: { wait: t("Waiting for approval in a browser", "ব্রাউজারে অনুমোদনের অপেক্ষা"), review: t("Approval link", "অনুমোদনের লিংক"), password: t("New password link", "নতুন পাসওয়ার্ডের লিংক") }[l.kind], lines: [[t("Whose", "কার"), l.adminId && name(l.adminId)], [t("Expires", "মেয়াদ শেষ"), w.when(l.expiresAt)]] }),
    free: () => ({ kind: { $ne: "review" } }), why: () => t("This link can take the admin access away from the mailbox. It goes when the admin is deleted.", "এই লিংক দিয়েই ইমেইল থেকে অ্যাডমিন বাদ দেওয়া যায়। অ্যাডমিন মুছলে এটাও মুছে যাবে।"),
  }),
};
function kindOf(name: string) {
  if (!Object.hasOwn(KINDS, name)) throw new Trouble(404, "nothing", t("There is nothing here.", "এখানে কিছু নেই।"));
  return KINDS[name];
}
const shown = (k: Kind<{ _id: string }>, id: string) => (k.secret ? sha(`row:${id}`).slice(0, 24) : id);

export async function shelves(): Promise<Shelves> {
  const [counts, used] = await Promise.all([
    Promise.all(Object.entries(KINDS).map(async ([id, k]) => ({ id, count: await k.model.countDocuments({}) }))),
    mongoose.connection.db!.stats().then((s) => Number(s.dataSize) + Number(s.indexSize), () => null), // not every database lets us ask
  ]);
  return { shelves: counts, used };
}

export async function see(name: string, { q, page }: Looked, me: AdminDoc, session: string): Promise<Rows> {
  const k = kindOf(name);
  if (name === "jobs") await passTime();
  const who = async () => (await Promise.all([User.find({ $or: personWords(q) }, "_id").limit(500).lean(), Admin.find({ $or: [{ name: contains(q) }, { email: contains(q) }] }, "_id").limit(100).lean()])).flat().map((x) => x._id);
  const free = k.free?.(me, session) ?? {};
  const [{ rows, ...rest }, howMany] = await Promise.all([
    pageOf(k.model, q ? { $or: await k.search(q, who) } : {}, page, { [k.sort ?? "createdAt"]: -1, _id: 1 }, k.fields), k.model.countDocuments(free),
  ]);
  const ids = [...new Set(rows.flatMap((r) => k.people?.(r) ?? []).filter((x): x is string => Boolean(x)))];
  const [users, adminsToo, may] = await Promise.all([
    User.find({ _id: { $in: ids } }, "name").lean(), Admin.find({ _id: { $in: ids } }, "name").lean(), k.model.find({ $and: [{ _id: { $in: rows.map((r) => r._id) } }, free] }, "_id").lean(),
  ]);
  const names = new Map([...users, ...adminsToo].map((p) => [p._id, p.name])), mayGo = new Set(may.map((r) => r._id));
  const name_: Names = (id) => names.get(id ?? "") ?? (sampleById(id) ? `${sampleById(id)!.name} (${t("sample", "নমুনা")})` : t("Somebody deleted", "মুছে ফেলা কেউ"));
  const items = rows.map((r): Row => {
    const { title, lines, photo } = k.row(r, name_, words());
    return { id: shown(k, r._id), title, photo, lines: lines.filter((l): l is [string, string] => Boolean(l[1])), kept: mayGo.has(r._id) ? null : k.why?.() ?? t("This cannot be deleted.", "এটা মোছা যাবে না।") };
  });
  return { ...rest, items, hidden: k.hidden(), free: howMany };
}

const Gone = z.union([z.object({ id: z.string().max(60) }), z.object({ all: z.literal(true), count: z.string().max(12) })]);
/** Cannot be undone. Deleting all of a kind also needs their number typed, and stops if that number has changed. */
export async function remove(name: string, input: unknown, me: AdminDoc, session: string): Promise<number> {
  const k = kindOf(name), body = Gone.parse(input), free = k.free?.(me, session) ?? {};
  const all = "all" in body;
  const found = (all || k.secret ? await k.model.find(free, "_id").lean() : await k.model.find({ $and: [{ _id: body.id }, free] }, "_id").lean()).filter((r) => all || shown(k, r._id) === body.id);
  if (all && Number(toEnDigits(body.count) || NaN) !== found.length) throw badInput(t(`The number does not match. ${words().num(found.length)} can be deleted now.`, `সংখ্যাটা মিলছে না। এখন মোছা যাবে ${words().num(found.length)}টা।`));
  if (!found.length) throw new Trouble(409, "too_late", t("This cannot be deleted, or it is already gone.", "এটা মোছা যাবে না, অথবা আগেই মোছা হয়েছে।"));
  const ids = found.map((r) => r._id);
  // Named before it goes. What sits on a shelf without a name of its own is logged by the shelf.
  const one = all ? null : ((await k.model.findById(ids[0], k.fields).lean()) as { _id: string } | null);
  await (k.remove ? k.remove(ids) : k.model.deleteMany({ _id: { $in: ids } }));
  const own = { people: "person", jobs: "job", admins: "admin" }[name];
  if (one && own) { const { name = "", customerName = "", trade } = one as { name?: string; customerName?: string; trade?: string }; await note(me, "delete", own, { id: ids[0], name: name || customerName, about: trade }); }
  else await note(me, "clear", "data", { id: name, name: "", about: name, count: ids.length });
  return ids.length;
}
