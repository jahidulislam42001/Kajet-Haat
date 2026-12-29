/**
 * Who runs the site. An admin account is apart from customers and workers: a name, an email and a password.
 * Anyone may sign up, but the owner gets an email about it, and nobody gets in before the owner says yes. The same
 * emailed link takes the access away again later. The owner's own account needs only the emailed code.
 */
import { randomBytes, randomInt } from "node:crypto";
import { z } from "zod";
import { Admin, AdminLink, AdminLog, AdminSession, File, isDuplicate, Limit, newId, type AdminDoc } from "./db.ts";
import { fileUrl, keepPhoto } from "./files.ts";
import { langNow, says, t } from "./lang.ts";
import { cookie, hashSecret, limit, secretFits, sha, tokenIn } from "./login.ts";
import { limitMail, mailReady, needMail, onThisComputer, owner, sendApproved, sendCode, sendPasswordLink, sendRejected, sendReview } from "./mail.ts";
import { badInput, Trouble } from "./trouble.ts";
import type { AdminMe } from "../lib/admin-types.ts";

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const COOKIE = "kh_admin", WHERE = "Path=/api/admin; SameSite=Strict";
const STAY = 7 * DAY;

const Name = z.string().trim().min(2, says("Enter your name.", "আপনার নাম দিন।")).max(60);
const Email = z.string().trim().toLowerCase().max(120).pipe(z.email(says("That email does not look right.", "ইমেইলটা ঠিক হয়নি।")));
const Password = z.string().min(8, says("The password needs at least 8 characters.", "পাসওয়ার্ডে অন্তত ৮টা অক্ষর লাগবে।")).max(200)
  .refine((p) => new Set(p).size > 3 && !/^(?:password|12345678|qwertyui)/i.test(p), says("That password is easy to guess. Choose another.", "এই পাসওয়ার্ড সহজেই ধরা যায়। অন্য একটা দিন।"));
const Token = z.string().regex(/^[\w-]{43}$/, says("The link is not right. Press the button in the email again.", "লিংকটা ঠিক নেই। ইমেইলের বোতামে আবার চাপ দিন।"));
const secret = () => randomBytes(32).toString("base64url");
const expired = () => badInput(t("The link has expired or was already used.", "লিংকটার মেয়াদ শেষ, অথবা আগেই ব্যবহার হয়েছে।"));

export const adminView = (a: AdminDoc): AdminMe => ({ id: a._id, name: a.name, email: a.email, role: a.role, phone: a.phone, photo: fileUrl(a.photoId)?.replace("/api/", "/api/admin/") ?? null });
const allowed = (a: AdminDoc | null): a is AdminDoc & { passwordHash: string } => a?.status === "approved" && Boolean(a.passwordHash);

/** Keeps a record of what was done. The name is copied, because the person may be gone later. */
export const note = (by: AdminDoc | null, action: string, kind: string, target: { id: string; name: string; about?: string; count?: number }, reason = "") =>
  AdminLog.create({ _id: newId(), adminId: by?._id ?? "", adminName: by?.name ?? "mailbox", action, kind, targetId: target.id, targetName: target.name, about: target.about, count: target.count, reason });

// Getting an account ------------------------------------------------------------

/** Nothing is saved, and nobody is asked, until the emailed code is entered. The answer is the same for every address. */
export async function signUp(input: unknown, ip: string) {
  needMail();
  const { name, email, password } = z.object({ name: Name, email: Email, password: Password }).parse(input);
  await limitMail(email, ip);
  const ticket = secret(), code = String(randomInt(1_000_000)).padStart(6, "0");
  await AdminLink.create({
    _id: sha(ticket), kind: "code", adminId: null, expiresAt: new Date(Date.now() + 30 * MINUTE),
    signup: { email, name, passwordHash: await hashSecret(password), code: sha(`${ticket}:${code}`), lang: langNow() },
  });
  await sendCode(email, code);
  return { ticket };
}

/** The right code proves the address is theirs, so from here on the answer may say what is known about it. */
export async function enterCode(input: unknown, ip: string): Promise<{ status: "pending" | "rejected" | "exists"; owner?: undefined } | { status: "approved"; owner: AdminDoc }> {
  const { ticket, code } = z.object({ ticket: Token, code: z.string().regex(/^\d{6}$/, says("The code has 6 digits.", "কোডে ৬টা সংখ্যা লাগবে।")) }).parse(input);
  await limit("admin-link", ip, 60, 15 * MINUTE);
  const which = { _id: sha(ticket), kind: "code" as const, expiresAt: { $gt: new Date() } };
  // Counted before checking, so many guesses at the same moment do not slip through.
  const row = await AdminLink.findOneAndUpdate({ ...which, tries: { $lt: 5 } }, { $inc: { tries: 1 } }, { returnDocument: "after" }).lean();
  if (!row?.signup) throw badInput(t("The code has expired, or there were too many wrong tries. Start again from the beginning.", "কোডের মেয়াদ শেষ, অথবা অনেকবার ভুল হয়েছে। আবার প্রথম থেকে শুরু করুন।"));
  if (row.signup.code !== sha(`${ticket}:${code}`)) throw badInput(t("The code does not match. Look at the newest email.", "কোডটা মিলছে না। সবচেয়ে নতুন ইমেইলটা দেখুন।"));
  if (!(await AdminLink.findOneAndDelete(which).lean())) throw badInput(t("The code was already used.", "কোডটা আগেই ব্যবহার হয়েছে।"));
  const { email, name, passwordHash, lang } = row.signup;
  // Signing up again while waiting corrects a mistake in the name or password. The code came out of the owner's mailbox,
  // which is where the yes would come from, so the owner does not have to ask themself.
  const own = email === owner();
  const save = () => Admin.findOneAndUpdate({ email, status: own ? { $ne: "approved" as const } : "pending" }, { $set: { name, passwordHash, lang, ...(own && { status: "approved" as const }) }, $setOnInsert: { _id: newId(), createdAt: new Date() } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }).lean();
  let a: AdminDoc | null;
  try { a = await save(); if (own) return { status: "approved", owner: a! }; } catch (e) { if (!isDuplicate(e)) throw e; a = await Admin.findOne({ email }).lean(); }
  if (a!.status === "rejected") return { status: "rejected" };
  if (a!.status === "approved") return { status: "exists" };
  await limit("admin-ask", "day", 30, DAY, t("Many people signed up today. Try again tomorrow.", "আজ অনেকে সাইন আপ করেছেন। কালকে আবার চেষ্টা করুন।")); // strangers cannot flood the mailbox
  const token = secret();
  await AdminLink.create({ _id: sha(token), kind: "review", adminId: a!._id, expiresAt: new Date(Date.now() + 3650 * DAY) });
  await sendReview(a!, token);
  return { status: "pending" };
}

// Deciding from the mailbox, where nobody is signed in ----------------------------

async function underReview(token: string, ip: string) {
  await limit("admin-link", ip, 60, 15 * MINUTE);
  const row = await AdminLink.findOne({ _id: sha(token), kind: "review", expiresAt: { $gt: new Date() } }).lean();
  const a = row && (await Admin.findById(row.adminId).lean());
  if (!a) throw expired();
  return a;
}
const asked = (a: AdminDoc) => ({ name: a.name, email: a.email, status: a.status });
/** Opening the link changes nothing: programs that scan emails open links too. */
export const seeRequest = async (input: unknown, ip: string) => asked(await underReview(z.object({ token: Token }).parse(input).token, ip));
export async function decide(input: unknown, ip: string) {
  const { token, yes } = z.object({ token: Token, yes: z.boolean() }).parse(input);
  const old = await underReview(token, ip), status = yes ? "approved" : "rejected";
  if (old.status === status) return asked(old);
  const a = await Admin.findOneAndUpdate({ _id: old._id }, { $set: { status } }, { returnDocument: "after" }).lean();
  if (!a) throw expired();
  if (!yes) await Promise.all([AdminSession.deleteMany({ adminId: a._id }), AdminLink.deleteMany({ adminId: a._id, kind: "password" })]);
  await note(null, yes ? "approve" : old.status === "approved" ? "remove" : "reject", "admin", { id: a._id, name: a.name });
  // The decision stands even when the email about it cannot be sent.
  if (yes || old.status === "pending") await (yes ? sendApproved : sendRejected)(a.email, a.lang).catch((e) => { if (!(e instanceof Trouble)) throw e; });
  return asked(a);
}

// Signing in ------------------------------------------------------------------------

let nobody: Promise<string> | undefined;
/** Checks as slowly when there is no such account, so the time taken does not tell. */
const passwordFits = async (password: string, a: AdminDoc | null) =>
  (await secretFits(password, a?.passwordHash ?? (await (nobody ??= hashSecret(secret()))))) && Boolean(a?.passwordHash);

export async function enterAdmin(input: unknown, ip: string): Promise<AdminDoc> {
  const { email, password } = z.object({ email: Email, password: z.string().min(1, says("Enter your password.", "পাসওয়ার্ড দিন।")).max(200) }).parse(input);
  const wait = t("Too many wrong tries. Try again in 15 minutes.", "অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।");
  await limit("admin-in-ip", ip, 60, 15 * MINUTE, wait);
  const tries = await limit("admin-in", email, 8, 15 * MINUTE, wait);
  const a = await Admin.findOne({ email }).lean();
  if (!(await passwordFits(password, a))) throw new Trouble(401, "wrong_password", t("The email or password does not match.", "ইমেইল বা পাসওয়ার্ড মিলছে না।"));
  await Limit.deleteOne({ _id: tries });
  // Said only to somebody who knows the password.
  if (a!.status === "pending") throw new Trouble(403, "pending", t("Your account is still waiting for approval. You will get an email when it is approved.", "আপনার অ্যাকাউন্ট এখনো অনুমোদনের অপেক্ষায়। অনুমোদন হলে ইমেইল পাবেন।"));
  if (!allowed(a)) throw new Trouble(403, "rejected", t("This account can no longer log in.", "এই অ্যাকাউন্ট দিয়ে আর লগ ইন করা যাবে না।"));
  return a;
}
export async function stayAdmin(r: Request, adminId: string) {
  const token = secret();
  await AdminSession.create({ _id: sha(token), adminId, expiresAt: new Date(Date.now() + STAY) });
  return cookie(r, token, STAY / 1000, COOKIE, WHERE);
}
const sessionId = (r: Request) => { const t = tokenIn(r, COOKIE); return t ? sha(t) : null; };
export async function leaveAdmin(r: Request) {
  await AdminSession.deleteOne({ _id: sessionId(r) ?? "" });
  return cookie(r, "", 0, COOKIE, WHERE);
}
/** The admin behind a request. Access that was taken away ends here, with the very next request. */
export async function whichAdmin(r: Request): Promise<{ admin: AdminDoc; session: string } | null> {
  const session = sessionId(r);
  const s = session && (await AdminSession.findOne({ _id: session, expiresAt: { $gt: new Date() } }).lean());
  const a = s ? await Admin.findById(s.adminId).lean() : null;
  if (!allowed(a)) return null;
  if (Date.now() - (a.lastSeen?.getTime() ?? 0) > 5 * MINUTE) await Admin.updateOne({ _id: a._id }, { $set: { lastSeen: new Date() } });
  return { admin: a, session: session! };
}
/** What the log-in page needs to know. The owner's address is not part of it. */
export const door = () => ({ mail: mailReady(), local: onThisComputer() });

/** For looking around on your own computer without setting up emails. There is no such door on the real site. */
export async function enterDemo(): Promise<AdminDoc> {
  if (!onThisComputer()) throw new Trouble(404, "nothing", t("There is nothing here.", "এখানে কিছু নেই।"));
  const email = "demo@kajer-haat.example", passwordHash = await hashSecret(secret());
  return (await Admin.findOneAndUpdate({ email }, { $set: { status: "approved" }, $setOnInsert: { _id: newId(), name: "Demo Admin", passwordHash, createdAt: new Date() } }, { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }).lean())!;
}

// A forgotten password -----------------------------------------------------------------

/** The same answer when there is no such account. */
export async function forgotPassword(input: unknown, ip: string) {
  needMail();
  const { email } = z.object({ email: Email }).parse(input);
  await limitMail(email, ip);
  const a = await Admin.findOne({ email, status: "approved" }).lean();
  if (!a) return;
  const token = secret();
  await AdminLink.create({ _id: sha(token), kind: "password", adminId: a._id, expiresAt: new Date(Date.now() + HOUR) });
  await sendPasswordLink(email, token);
}
export async function newPassword(input: unknown, ip: string): Promise<AdminDoc> {
  const { token, password } = z.object({ token: Token, password: Password }).parse(input);
  await limit("admin-link", ip, 60, 15 * MINUTE);
  const passwordHash = await hashSecret(password);
  const row = await AdminLink.findOneAndDelete({ _id: sha(token), kind: "password", expiresAt: { $gt: new Date() } }).lean();
  const a = row && (await Admin.findOneAndUpdate({ _id: row.adminId, status: "approved" }, { $set: { passwordHash } }, { returnDocument: "after" }).lean());
  if (!a) throw expired();
  await Promise.all([AdminSession.deleteMany({ adminId: a._id }), AdminLink.deleteMany({ adminId: a._id, kind: "password" })]);
  return a;
}

// Their own profile ---------------------------------------------------------------------

export async function changeMe(a: AdminDoc, input: unknown): Promise<AdminDoc> {
  const p = z.object({ name: Name, role: z.string().trim().max(60), phone: z.string().trim().max(20).regex(/^[+\d০-৯ ()-]*$/, says("That number does not look right.", "নম্বরটা ঠিক হয়নি।")), photo: z.string().max(900_000).nullable() }).parse(input);
  let photoId = a.photoId;
  if (p.photo !== adminView(a).photo) {
    if (p.photo) await limit("photo", a._id, 20, DAY);
    photoId = await keepPhoto(a._id, null, p.photo, true);
  }
  const saved = await Admin.findOneAndUpdate({ _id: a._id }, { $set: { name: p.name, role: p.role, phone: p.phone, photoId } }, { returnDocument: "after" }).lean();
  if (a.photoId && a.photoId !== photoId) await File.deleteOne({ _id: a.photoId });
  return saved ?? a;
}
/** Every other phone and computer is signed out. */
export async function changePassword(a: AdminDoc, session: string, input: unknown) {
  const { old, password } = z.object({ old: z.string().max(200), password: Password }).parse(input);
  const tries = await limit("admin-old", a._id, 8, 15 * MINUTE);
  if (!(await passwordFits(old, a))) throw badInput(t("The current password does not match.", "এখনকার পাসওয়ার্ডটা মিলছে না।"));
  await Admin.updateOne({ _id: a._id }, { $set: { passwordHash: await hashSecret(password) } });
  await Promise.all([Limit.deleteOne({ _id: tries }), AdminSession.deleteMany({ adminId: a._id, _id: { $ne: session } }), AdminLink.deleteMany({ adminId: a._id, kind: "password" })]);
}
/** Removes admin accounts and everything that belongs to them. What they did stays in the log. */
export async function removeAdmins(ids: string[]) {
  await Admin.deleteMany({ _id: { $in: ids } });
  await Promise.all([AdminSession.deleteMany({ adminId: { $in: ids } }), AdminLink.deleteMany({ adminId: { $in: ids } }), File.deleteMany({ ownerId: { $in: ids } })]);
}
