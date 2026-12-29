/** The database: what is kept in it, and one shared connection. */
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import type { TradeId } from "../lib/trades.ts";
import type { Day, JobStatus } from "../lib/types.ts";
import { Trouble } from "./trouble.ts";
import type { Lang } from "../lib/admin-words.ts";

export const newId = () => randomBytes(12).toString("hex");

/** One person. The same person can call workers and also be a worker. */
export type UserDoc = {
  _id: string; phone: string; name: string; pinHash: string; area: string; address: string; createdAt: Date;
  /** Filled in when they join as a worker. */
  worker: { trades: TradeId[]; area: string; fee: number; photoId: string | null; look: number; on: boolean } | null;
  /** An admin has shut this person out, and why. These three are missing on accounts nobody has looked at. */
  bannedAt?: Date | null; banReason?: string;
  /** An admin called the number and it really is theirs. */
  checkedAt?: Date | null;
};
export type SessionDoc = { _id: string; userId: string; expiresAt: Date };
export type JobDoc = {
  _id: string; customerId: string; customerName: string;
  trade: TradeId; area: string; address: string; day: Day; note: string;
  voiceId: string | null; photoId: string | null;
  /** The worker the customer chose. null means "tell everyone nearby". */
  askedId: string | null;
  /** The sample worker who will say yes, when no real worker can be asked. */
  sampleId: string | null;
  workerId: string | null;
  /** The same as workerId while a real worker is on the job, otherwise missing. Unique, so nobody has two at once. */
  holder?: string;
  fee: number | null;
  /** Workers who said no. They are not asked again. */
  refusedBy: string[];
  status: JobStatus;
  /** What the customer says they paid, and what the worker says they got. */
  paid: number | null; got: number | null;
  mood: 1 | 2 | 3 | null;
  /** The customer cancelled after this worker had said yes, and the worker has not seen it yet. */
  tellWorker: string | null;
  /** Why an admin stopped this job, if one did. */
  stopReason?: string | null;
  createdAt: Date;
  /** After this moment it is too late for anyone to say yes. */
  openUntil: Date;
};
export type FileDoc = { _id: string; ownerId: string; jobId: string | null; type: string; data: Buffer; expiresAt?: Date; /** An admin's photo, which only admins see. */ forAdmins?: boolean };
export type LimitDoc = { _id: string; count: number; expiresAt: Date };

/** Somebody who runs the site. Admins have their own accounts, apart from customers and workers. */
/** `lang` is for the emails they get. */
export type AdminDoc = {
  _id: string; email: string; name: string; passwordHash: string | null; status: "pending" | "approved" | "rejected";
  role: string; phone: string; photoId: string | null; createdAt: Date; lastSeen: Date | null; lang: Lang;
};
export type AdminSessionDoc = { _id: string; adminId: string; createdAt: Date; expiresAt: Date };
/** A code or link sent by email. Only a one-way hash of it is stored, as the _id. */
export type AdminLinkDoc = {
  _id: string; kind: "code" | "review" | "password"; adminId: string | null; tries: number; expiresAt: Date;
  /** What a new admin typed. It becomes an account only after they enter the emailed code. */
  signup: { email: string; name: string; passwordHash: string; code: string; lang: Lang } | null;
};
/** Kept without words of our own, so it can be read in either language. `about` is the kind of work or the shelf, `count` how many went at once. */
export type AdminLogDoc = { _id: string; adminId: string; adminName: string; action: string; kind: string; targetId: string; targetName: string; about: string; count: number; reason: string; createdAt: Date };

const { Schema } = mongoose;
const text = { type: String, required: true };
const maybe = { type: String, default: null };
const options = { versionKey: false as const, autoIndex: false };

const userSchema = new Schema<UserDoc>({
  _id: text, phone: { ...text, unique: true }, name: text, pinHash: text, area: text,
  address: { type: String, default: "" }, createdAt: { type: Date, default: Date.now },
  worker: {
    type: new Schema({ trades: [String], area: String, fee: Number, photoId: maybe, look: Number, on: Boolean }, { _id: false }),
    default: null,
  },
  bannedAt: { type: Date, default: null }, banReason: { type: String, default: "" }, checkedAt: { type: Date, default: null },
}, options);
userSchema.index({ createdAt: -1 });
userSchema.index({ "worker.area": 1, "worker.trades": 1 });

const sessionSchema = new Schema<SessionDoc>({ _id: text, userId: { ...text, index: true }, expiresAt: { type: Date, index: { expires: 0 } } }, options);

const jobSchema = new Schema<JobDoc>({
  _id: text, customerId: text, customerName: { type: String, default: "" },
  trade: text, area: text, address: { type: String, default: "" }, day: text, note: { type: String, default: "" },
  voiceId: maybe, photoId: maybe, askedId: maybe, sampleId: maybe, workerId: maybe,
  holder: { type: String, index: { unique: true, sparse: true } },
  fee: { type: Number, default: null }, refusedBy: { type: [String], default: [] },
  status: { type: String, default: "open" }, paid: { type: Number, default: null }, got: { type: Number, default: null },
  mood: { type: Number, default: null }, tellWorker: maybe, stopReason: maybe,
  createdAt: { type: Date, default: Date.now }, openUntil: { type: Date, required: true },
}, options);
jobSchema.index({ customerId: 1, createdAt: -1 });
jobSchema.index({ workerId: 1, status: 1 });
jobSchema.index({ status: 1, area: 1, trade: 1 });
jobSchema.index({ createdAt: -1 });

const fileSchema = new Schema<FileDoc>({
  _id: text, ownerId: { ...text, index: true }, jobId: maybe, type: text, data: Buffer, expiresAt: { type: Date, index: { expires: 0 } }, forAdmins: Boolean,
}, options);
const limitSchema = new Schema<LimitDoc>({ _id: text, count: Number, expiresAt: { type: Date, index: { expires: 0 } } }, options);

const now = { type: Date, default: Date.now }, ends = { type: Date, index: { expires: 0 } };
const adminSchema = new Schema<AdminDoc>({
  _id: text, email: { ...text, unique: true }, name: text, passwordHash: maybe, status: { type: String, default: "pending" },
  role: { type: String, default: "" }, phone: { type: String, default: "" }, photoId: maybe, createdAt: now, lastSeen: { type: Date, default: null }, lang: { type: String, default: "en" },
}, options);
const adminSessionSchema = new Schema<AdminSessionDoc>({ _id: text, adminId: { ...text, index: true }, createdAt: now, expiresAt: ends }, options);
const adminLinkSchema = new Schema<AdminLinkDoc>({
  _id: text, kind: text, adminId: maybe, tries: { type: Number, default: 0 }, expiresAt: ends,
  signup: { type: new Schema({ email: String, name: String, passwordHash: String, code: String, lang: String }, { _id: false }), default: null },
}, options);
const adminLogSchema = new Schema<AdminLogDoc>({
  _id: text, adminId: { type: String, default: "" }, adminName: text, action: text, kind: text, targetId: { type: String, default: "" },
  targetName: { type: String, default: "" }, about: { type: String, default: "" }, count: { type: Number, default: 0 }, reason: { type: String, default: "" }, createdAt: { ...now, index: true },
}, options);
/** A sample worker (lib/people.ts) an admin has taken off the site. Bringing them back removes this. */
const hiddenSampleSchema = new Schema<{ _id: string; hiddenAt: Date }>({ _id: text, hiddenAt: now }, options);
const metaSchema = new Schema<{ _id: string; version: number }>({ _id: text, version: Number }, options);

// The development server loads this file again after every change, so an existing model is reused.
const model = <T,>(name: string, schema: mongoose.Schema<T>) => (mongoose.models[name] as mongoose.Model<T>) ?? mongoose.model<T>(name, schema);
export const User = model<UserDoc>("User", userSchema);
export const Session = model<SessionDoc>("Session", sessionSchema);
export const Job = model<JobDoc>("Job", jobSchema);
export const File = model<FileDoc>("File", fileSchema);
export const Limit = model<LimitDoc>("Limit", limitSchema);
export const Admin = model<AdminDoc>("Admin", adminSchema);
export const AdminSession = model<AdminSessionDoc>("AdminSession", adminSessionSchema);
export const AdminLink = model<AdminLinkDoc>("AdminLink", adminLinkSchema);
export const AdminLog = model<AdminLogDoc>("AdminLog", adminLogSchema);
export const HiddenSample = model<{ _id: string; hiddenAt: Date }>("HiddenSample", hiddenSampleSchema);
const Meta = model<{ _id: string; version: number }>("Meta", metaSchema);

mongoose.set("bufferCommands", false); // fail straight away instead of waiting while disconnected

const SETUP = 2; // raise when an index changes
const shared = globalThis as unknown as { kajerHaatDb?: Promise<void> };

/** Connects once and keeps the connection for later requests. */
export function connect(): Promise<void> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return Promise.reject(new Trouble(503, "no_database", "এখন কাজ হচ্ছে না। একটু পরে আবার চেষ্টা করুন।"));
  shared.kajerHaatDb ??= open(uri).catch((e) => {
    shared.kajerHaatDb = undefined; // let the next request try again
    console.error("[db]", e.message);
    throw new Trouble(503, "no_database", "এখন কাজ হচ্ছে না। একটু পরে আবার চেষ্টা করুন।");
  });
  return shared.kajerHaatDb;
}

async function open(uri: string) {
  if (mongoose.connection.readyState !== 1) {
    // Without a name in the address MongoDB would use a database called "test".
    const named = /^mongodb(?:\+srv)?:\/\/[^/]+\/[^?]+/.test(uri);
    await mongoose.connect(uri, { ...(named ? {} : { dbName: "kajer-haat" }), serverSelectionTimeoutMS: 8000, maxPoolSize: 10, maxIdleTimeMS: 60_000 });
  }
  const done = await Meta.findById("setup").lean();
  if (done && done.version >= SETUP) return;
  for (const m of [User, Session, Job, File, Limit, Admin, AdminSession, AdminLink, AdminLog]) await (m as mongoose.Model<any>).createIndexes();
  await Meta.updateOne({ _id: "setup" }, { $set: { version: SETUP } }, { upsert: true });
}

export async function disconnect() { shared.kajerHaatDb = undefined; await mongoose.disconnect(); }
export const isDuplicate = (e: unknown) => (e as { code?: number })?.code === 11000;
