/** The database: what is kept in it, and one shared connection. */
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import type { TradeId } from "../lib/trades.ts";
import type { Day, JobStatus } from "../lib/types.ts";
import { Trouble } from "./trouble.ts";

export const newId = () => randomBytes(12).toString("hex");

/** One person. The same person can call workers and also be a worker. */
export type UserDoc = {
  _id: string; phone: string; name: string; pinHash: string; area: string; address: string; createdAt: Date;
  /** Filled in when they join as a worker. */
  worker: { trades: TradeId[]; area: string; fee: number; photoId: string | null; look: number; on: boolean } | null;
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
  createdAt: Date;
  /** After this moment it is too late for anyone to say yes. */
  openUntil: Date;
};
export type FileDoc = { _id: string; ownerId: string; jobId: string | null; type: string; data: Buffer; expiresAt?: Date };
export type LimitDoc = { _id: string; count: number; expiresAt: Date };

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
}, options);
userSchema.index({ "worker.area": 1, "worker.trades": 1 });

const sessionSchema = new Schema<SessionDoc>({ _id: text, userId: { ...text, index: true }, expiresAt: { type: Date, index: { expires: 0 } } }, options);

const jobSchema = new Schema<JobDoc>({
  _id: text, customerId: text, customerName: { type: String, default: "" },
  trade: text, area: text, address: { type: String, default: "" }, day: text, note: { type: String, default: "" },
  voiceId: maybe, photoId: maybe, askedId: maybe, sampleId: maybe, workerId: maybe,
  holder: { type: String, index: { unique: true, sparse: true } },
  fee: { type: Number, default: null }, refusedBy: { type: [String], default: [] },
  status: { type: String, default: "open" }, paid: { type: Number, default: null }, got: { type: Number, default: null },
  mood: { type: Number, default: null }, tellWorker: maybe,
  createdAt: { type: Date, default: Date.now }, openUntil: { type: Date, required: true },
}, options);
jobSchema.index({ customerId: 1, createdAt: -1 });
jobSchema.index({ workerId: 1, status: 1 });
jobSchema.index({ status: 1, area: 1, trade: 1 });

const fileSchema = new Schema<FileDoc>({
  _id: text, ownerId: { ...text, index: true }, jobId: maybe, type: text, data: Buffer, expiresAt: { type: Date, index: { expires: 0 } },
}, options);
const limitSchema = new Schema<LimitDoc>({ _id: text, count: Number, expiresAt: { type: Date, index: { expires: 0 } } }, options);
const metaSchema = new Schema<{ _id: string; version: number }>({ _id: text, version: Number }, options);

// The development server loads this file again after every change, so an existing model is reused.
const model = <T,>(name: string, schema: mongoose.Schema<T>) => (mongoose.models[name] as mongoose.Model<T>) ?? mongoose.model<T>(name, schema);
export const User = model<UserDoc>("User", userSchema);
export const Session = model<SessionDoc>("Session", sessionSchema);
export const Job = model<JobDoc>("Job", jobSchema);
export const File = model<FileDoc>("File", fileSchema);
export const Limit = model<LimitDoc>("Limit", limitSchema);
const Meta = model<{ _id: string; version: number }>("Meta", metaSchema);

mongoose.set("bufferCommands", false); // fail straight away instead of waiting while disconnected

const SETUP = 1; // raise when an index changes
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
  for (const m of [User, Session, Job, File, Limit]) await (m as mongoose.Model<any>).createIndexes();
  await Meta.updateOne({ _id: "setup" }, { $set: { version: SETUP } }, { upsert: true });
}

export async function disconnect() { shared.kajerHaatDb = undefined; await mongoose.disconnect(); }
export const isDuplicate = (e: unknown) => (e as { code?: number })?.code === 11000;
