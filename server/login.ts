/** Phone number and secret PIN, and remembering who is signed in on which phone. */
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { isDuplicate, Limit, newId, Session, User, type UserDoc } from "./db.ts";
import { t } from "./lang.ts";
import { badInput, Trouble } from "./trouble.ts";
import { normalizePhone, toEnDigits } from "../lib/phone.ts";
import { tooEasy } from "../lib/pin.ts";
import { AREAS } from "../lib/areas.ts";

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const COOKIE = "kh_session";
const STAY = 180 * DAY; // workers should not have to type their PIN again every week

// PINs and passwords are never stored, only a slow one-way hash of them: scrypt$N$r$p$salt$hash
const derive = promisify(scrypt) as (pin: string, salt: Buffer, size: number, o: object) => Promise<Buffer>;
const cost = (N: number, r: number, p: number) => ({ N, r, p, maxmem: 256 * N * r });
export async function hashSecret(secret: string) {
  const [N, r, p] = [2 ** 15, 8, 3];
  const salt = randomBytes(16);
  return ["scrypt", N, r, p, salt.toString("base64"), (await derive(secret, salt, 32, cost(N, r, p))).toString("base64")].join("$");
}
export async function secretFits(secret: string, stored: string) {
  const [, N, r, p, salt, hash] = stored.split("$");
  const want = Buffer.from(hash, "base64");
  return timingSafeEqual(await derive(secret, Buffer.from(salt, "base64"), want.length, cost(+N, +r, +p)), want);
}

/** Counts tries in the database, because the server's copies do not share memory. */
export async function limit(name: string, who: string, max: number, window: number, message = t("Too many tries. Try again a little later.", "অনেকবার চেষ্টা হয়েছে। একটু পরে আবার করুন।")) {
  const slot = Math.floor(Date.now() / window);
  const bump = () => Limit.findOneAndUpdate(
    { _id: `${name}:${who}:${slot}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * window) } },
    { upsert: true, returnDocument: "after" }).lean();
  const row = await bump().catch((e) => { if (isDuplicate(e)) return bump(); throw e; });
  if (row!.count > max) throw new Trouble(429, "too_many", message);
  return row!._id;
}

function readPhone(input: unknown) {
  const phone = typeof input === "string" ? normalizePhone(input) : null;
  if (!phone) throw badInput("নম্বরটা ঠিক হয়নি। ০১ দিয়ে শুরু, মোট ১১টা সংখ্যা।");
  return phone;
}

/** Tells the screen whether to ask for the old PIN or for a new one. */
export async function isKnown(input: unknown, ip: string) {
  const phone = readPhone(input);
  // Many people share one address on mobile internet, so this is generous.
  await limit("look", ip, 100, 10 * MINUTE);
  return Boolean(await User.exists({ phone }));
}

/** Signs in, or makes the account when the number is new. */
export async function enter(input: { phone?: unknown; pin?: unknown; name?: unknown }, ip: string): Promise<UserDoc> {
  const phone = readPhone(input.phone);
  const pin = typeof input.pin === "string" ? toEnDigits(input.pin) : "";
  if (!/^\d{4}$/.test(pin)) throw badInput("পিনে ৪টা সংখ্যা লাগবে।");
  const user = await User.findOne({ phone }).lean();
  if (user) {
    // Counted before checking, so many guesses at the same moment do not slip through.
    const wait = "অনেকবার ভুল পিন দেওয়া হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।";
    const tries = [await limit("pin", phone, 5, 15 * MINUTE, wait), await limit("pin-day", phone, 20, DAY, wait)];
    if (!(await secretFits(pin, user.pinHash))) throw new Trouble(401, "wrong_pin", "পিন মিলছে না। আবার দিন।");
    await Limit.deleteMany({ _id: { $in: tries } });
    // Said only to somebody who knows the PIN.
    if (user.bannedAt) throw new Trouble(403, "banned", `এই নম্বর আটকে দেওয়া হয়েছে। কারণ: ${user.banReason}`);
    return user;
  }
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name.length < 2 || name.length > 60) throw new Trouble(404, "new_number", "এই নম্বর নতুন। আগে আপনার নাম দিন।");
  if (tooEasy(pin)) throw badInput("এই পিন সহজেই ধরা যায়। অন্য ৪টা সংখ্যা দিন।");
  await limit("new", ip, 30, HOUR);
  const fresh: UserDoc = { _id: newId(), phone, name, pinHash: await hashSecret(pin), area: AREAS[0].id, address: "", createdAt: new Date(), worker: null };
  try { await User.create(fresh); }
  catch (e) { if (isDuplicate(e)) throw new Trouble(409, "known_number", "এই নম্বরে আগেই নাম লেখানো আছে। আপনার পিন দিন।"); throw e; }
  return fresh;
}

// Signed in on this phone ---------------------------------------------------

export const sha = (token: string) => createHash("sha256").update(token).digest("hex");
export const tokenIn = (r: Request, name = COOKIE) => r.headers.get("cookie")?.match(new RegExp(`(?:^|; )${name}=([\\w-]{43})(?:;|$)`))?.[1];
export function cookie(r: Request, value: string, seconds: number, name = COOKIE, where = "Path=/; SameSite=Lax") {
  const https = new URL(r.url).protocol === "https:" || r.headers.get("x-forwarded-proto") === "https";
  return `${name}=${value}; ${where}; Max-Age=${seconds}; HttpOnly${https ? "; Secure" : ""}`;
}

export async function stayIn(r: Request, userId: string) {
  const token = randomBytes(32).toString("base64url");
  await Session.create({ _id: sha(token), userId, expiresAt: new Date(Date.now() + STAY) });
  return cookie(r, token, STAY / 1000);
}
export async function goOut(r: Request) {
  const token = tokenIn(r);
  if (token) await Session.deleteOne({ _id: sha(token) });
  return cookie(r, "", 0);
}
export async function whoIs(r: Request): Promise<UserDoc | null> {
  const token = tokenIn(r);
  if (!token) return null;
  const s = await Session.findOne({ _id: sha(token), expiresAt: { $gt: new Date() } }).lean();
  const user = s && (await User.findById(s.userId).lean());
  return user && !user.bannedAt ? user : null;
}
