"use client";
import { useSyncExternalStore } from "react";
import type { TradeId } from "./trades.ts";
import { ASKS, CUSTOMERS, findWorkers, workerById } from "./people.ts";

/**
 * Everything the site remembers. For now it lives in the visitor's own browser.
 * When the back end is built, only the functions in this file need to call it.
 */
export type Day = "now" | "today" | "tomorrow";
export type Job = {
  id: string; trade: TradeId; area: string; address: string; day: Day; note: string;
  voice: string | null; photo: string | null;
  /** The worker the customer chose. null means "tell everyone nearby". */
  askedId: string | null;
  workerId: string | null;
  status: "open" | "accepted" | "done" | "cancelled";
  paid: number | null; mood: 1 | 2 | 3 | null; createdAt: number;
};
export type Offer = {
  id: string; trade: TradeId; text: string; name: string; address: string; day: Day; forMe: boolean;
};
export type WorkerMe = {
  trades: TradeId[]; area: string; fee: number; photo: string | null; look: number; on: boolean;
  offers: Offer[]; active: Offer | null; jobsDone: number; earned: number;
};
export type State = {
  name: string; phone: string | null; area: string; address: string; jobs: Job[]; worker: WorkerMe | null;
};

const KEY = "kajer-haat-1";
const EMPTY: State = { name: "", phone: null, area: "mirpur", address: "", jobs: [], worker: null };

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  try { state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { state = EMPTY; }
  loaded = true;
}
function subscribe(fn: () => void) {
  if (!loaded) { load(); queueMicrotask(fn); }
  listeners.add(fn);
  const other = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { load(); fn(); } };
  window.addEventListener("storage", other);
  return () => { listeners.delete(fn); window.removeEventListener("storage", other); };
}
function set(change: Partial<State>) {
  if (!loaded) load();
  state = { ...state, ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // The phone's storage is full. Drop recordings and photos from old jobs and try once more.
    state = { ...state, jobs: state.jobs.map((j, i) => (i === 0 ? j : { ...j, voice: null, photo: null })) };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* keep working from memory */ }
  }
  listeners.forEach((f) => f());
}

/** null until the browser's saved data has been read, so the page never flashes the wrong thing. */
export function useStore(): State | null {
  return useSyncExternalStore(subscribe, () => (loaded ? state : null), () => null);
}

const newId = () => Math.random().toString(36).slice(2, 10);

export const setArea = (area: string) => set({ area });
export const signIn = (name: string, phone: string) => set({ name: name.trim() || state.name, phone });
export const forgetMe = () => set(EMPTY);

// Customer ---------------------------------------------------------------

export function makeJob(j: Pick<Job, "trade" | "area" | "address" | "day" | "note" | "voice" | "photo" | "askedId">): string {
  const job: Job = { ...j, id: newId(), workerId: null, status: "open", paid: null, mood: null, createdAt: Date.now() };
  set({ area: j.area, address: j.address, jobs: [job, ...state.jobs].slice(0, 30) });
  return job.id;
}
const change = (id: string, c: Partial<Job>, from: Job["status"][]) =>
  set({ jobs: state.jobs.map((j) => (j.id === id && from.includes(j.status) ? { ...j, ...c } : j)) });

/** Stands in for the worker pressing "yes" on their own phone. */
export function sampleSaysYes(id: string) {
  const j = state.jobs.find((x) => x.id === id);
  const w = j && (workerById(j.askedId) ?? findWorkers(j.trade, j.area)[0]);
  if (w) change(id, { status: "accepted", workerId: w.id }, ["open"]);
}
export const cancelJob = (id: string) => change(id, { status: "cancelled" }, ["open", "accepted"]);
export const finishJob = (id: string, paid: number) => change(id, { status: "done", paid }, ["accepted"]);
export const rateJob = (id: string, mood: 1 | 2 | 3) => change(id, { mood }, ["done"]);

// Worker -----------------------------------------------------------------

function sampleOffers(trades: TradeId[], n: number, avoid: string[] = []): Offer[] {
  const fit = ASKS.filter((a) => trades.includes(a.trade) && !avoid.includes(a.text));
  return fit.sort(() => Math.random() - 0.5).slice(0, n).map((a, i) => {
    const c = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    return { id: newId(), trade: a.trade, text: a.text, ...c, day: (["now", "today", "tomorrow"] as Day[])[i % 3], forMe: i === 0 };
  });
}
export function becomeWorker(w: Pick<WorkerMe, "trades" | "area" | "fee" | "photo" | "look">) {
  const old = state.worker;
  set({
    area: w.area,
    worker: { ...w, on: true, offers: sampleOffers(w.trades, 3), active: null, jobsDone: old?.jobsDone ?? 0, earned: old?.earned ?? 0 },
  });
}
const setWorker = (c: Partial<WorkerMe>) => state.worker && set({ worker: { ...state.worker, ...c } });

export function switchWork(on: boolean) {
  const w = state.worker;
  if (w) setWorker({ on, offers: on && !w.offers.length && !w.active ? sampleOffers(w.trades, 2) : w.offers });
}
export const takeOffer = (id: string) => {
  const o = state.worker?.offers.find((x) => x.id === id);
  if (o) setWorker({ active: o, offers: state.worker!.offers.filter((x) => x.id !== id) });
};
export const refuseOffer = (id: string) => setWorker({ offers: state.worker?.offers.filter((x) => x.id !== id) ?? [] });
export function finishWork(money: number) {
  const w = state.worker;
  if (!w?.active) return;
  setWorker({
    active: null, jobsDone: w.jobsDone + 1, earned: w.earned + money,
    offers: w.offers.length ? w.offers : sampleOffers(w.trades, 2, [w.active.text]),
  });
}
export const giveBackWork = () => setWorker({ active: null });
