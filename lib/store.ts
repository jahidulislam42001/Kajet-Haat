"use client";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { AREAS } from "./areas.ts";
import type { TradeId } from "./trades.ts";
import type { Day, Me, Worker, WorkerMe } from "./types.ts";

/**
 * The only file through which the screens talk to the server.
 * Every change goes to the server first; the screen then shows what the server answered.
 */
export type State = Omit<Me, "phone"> & {
  /** null means nobody is signed in on this phone. */
  phone: string | null;
  /** The last try to reach the server failed, so this may be old or empty. */
  offline: boolean;
};

const AREA = "kajer-haat-area"; // the area this phone last looked at
const SIGNED = "kajer-haat-in"; // "somebody signed in here", so other visitors cost no request
const EMPTY: State = { name: "", phone: null, area: AREAS[0].id, address: "", jobs: [], worker: null, offline: false };

let state: State | null = null;
let sent = 0, shown = 0, changing = 0;
const listeners = new Set<() => void>();

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, v: string | null) => { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, v); } catch { /* private mode */ } };
function show(next: State) { state = next; listeners.forEach((f) => f()); }

/** Shows the server's answer, unless a newer one is already on the screen. */
function put(me: Me | null, ticket: number) {
  if (ticket < shown) return;
  shown = ticket;
  write(SIGNED, me ? "1" : null);
  const area = read(AREA);
  show({ ...EMPTY, ...me, area: area && AREAS.some((a) => a.id === area) ? area : me?.area ?? EMPTY.area });
}

async function call(method: string, path: string, body?: unknown): Promise<any> {
  const ticket = ++sent;
  let r: Response;
  try {
    r = await fetch(`/api/${path}`, { method, ...(body === undefined ? {} : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) });
  } catch { throw new Error("ইন্টারনেট পাওয়া যাচ্ছে না। নেট চালু করে আবার চেষ্টা করুন।"); }
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) {
    if (data?.error?.code === "signed_out") put(null, ticket);
    throw new Error(data?.error?.message ?? "এখন কাজ হচ্ছে না। একটু পরে আবার চেষ্টা করুন।");
  }
  if ("me" in data) put(data.me, ticket);
  return data;
}
async function change(method: string, path: string, body: unknown = {}) {
  changing++;
  try { return await call(method, path, body); } finally { changing--; }
}

/** Asks the server what is new. Waits while a change is on its way, so an old answer never hides it. */
export async function refresh() {
  if (changing) return;
  try { await call("GET", "me"); } catch { show({ ...(state ?? EMPTY), offline: true }); }
}
function begin() {
  write("kajer-haat-1", null); // what the first version of the site kept on the phone
  if (read(SIGNED)) void refresh(); else put(null, ++sent);
}
let begun = false;
function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!begun) { begun = true; queueMicrotask(begin); }
  return () => { listeners.delete(fn); };
}

/** null until it is known who is using this phone, so the page never flashes the wrong thing. */
export function useStore(): State | null {
  return useSyncExternalStore(subscribe, () => state, () => null);
}

/** Keeps a screen up to date while somebody is looking at it. 0 turns it off. */
export function useLive(ms: number) {
  useEffect(() => {
    if (!ms) return;
    const look = () => { if (document.visibilityState === "visible" && state?.phone) void refresh(); };
    const t = setInterval(look, ms);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", look); };
  }, [ms]);
}

/** Runs what a button does: one press at a time, with something to show if it fails. */
export function useAct() {
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState("");
  const act = useCallback(async (what: () => Promise<unknown>) => {
    setBusy(true); setTrouble("");
    try { await what(); return true; } catch (e) { setTrouble((e as Error).message); return false; } finally { setBusy(false); }
  }, []);
  const clear = useCallback(() => setTrouble(""), []);
  return { act, busy, trouble, clear };
}

/** Workers for one kind of work in one area. list is null while they are on their way. */
export function useWorkers(trade: TradeId | undefined, area: string | undefined) {
  const [found, setFound] = useState<{ key: string; list: Worker[] | null; trouble: string }>({ key: "", list: null, trouble: "" });
  const [again, setAgain] = useState(0);
  const key = trade && area ? `workers?trade=${trade}&area=${area}` : "";
  useEffect(() => {
    if (!key) return;
    let gone = false;
    call("GET", key).then((d) => { if (!gone) setFound({ key, list: d.workers, trouble: "" }); }, (e) => { if (!gone) setFound({ key, list: null, trouble: e.message }); });
    return () => { gone = true; };
  }, [key, again]);
  const now = found.key === key ? found : { list: null, trouble: "" };
  return { list: now.list, trouble: now.trouble, retry: () => { setFound({ key: "", list: null, trouble: "" }); setAgain((n) => n + 1); } };
}

export function setArea(area: string) { write(AREA, area); if (state) show({ ...state, area }); }

// Signing in -----------------------------------------------------------------

/** true when this number already has a PIN. */
export const isKnown = async (phone: string): Promise<boolean> => (await call("POST", "login/look", { phone })).known;
export const signIn = (phone: string, pin: string, name?: string) => change("POST", "login", { phone, pin, name });
export const signOut = () => change("DELETE", "login");
export const forgetMe = () => change("DELETE", "me");

// Customer -------------------------------------------------------------------

export async function makeJob(j: { trade: TradeId; area: string; address: string; day: Day; note: string; voice: string | null; photo: string | null; askedId: string | null }): Promise<string> {
  const { id } = await change("POST", "jobs", j);
  setArea(j.area);
  return id;
}
export const cancelJob = (id: string) => change("POST", `jobs/${id}/cancel`);
export const finishJob = (id: string, money: number) => change("POST", `jobs/${id}/finish`, { money });
export const rateJob = (id: string, mood: 1 | 2 | 3) => change("POST", `jobs/${id}/rate`, { mood });

// Worker ---------------------------------------------------------------------

export const becomeWorker = (w: Pick<WorkerMe, "trades" | "area" | "fee" | "photo" | "look"> & { name: string }) => change("PUT", "worker", w);
export const switchWork = (on: boolean) => change("PATCH", "worker", { on });
export const takeOffer = (id: string) => change("POST", `jobs/${id}/take`);
export const refuseOffer = (id: string) => change("POST", `jobs/${id}/refuse`);
export const finishWork = (id: string, money: number) => change("POST", `jobs/${id}/earned`, { money });
export const giveBackWork = (id: string) => change("POST", `jobs/${id}/giveback`);
export const sawCallOff = (id: string) => change("POST", `jobs/${id}/seen`);
