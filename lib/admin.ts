"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { AdminMe } from "./admin-types.ts";
import { langOf, WORDS, type Lang } from "./admin-words.ts";

let lang: Lang | null = null;
const speakers = new Set<() => void>();
const KEY = "kh-admin-lang";
const langNow = (): Lang => { try { lang ??= langOf(localStorage.getItem(KEY)); } catch { /* private mode */ } return lang ?? "en"; };
export function setLang(l: Lang) { lang = l; try { localStorage.setItem(KEY, l); } catch { /* private mode */ } speakers.forEach((f) => f()); }
/** Everything the admin's side can say, in the chosen language. */
export const useWords = () => WORDS[useSyncExternalStore((fn) => { speakers.add(fn); return () => { speakers.delete(fn); }; }, langNow, () => "en" as const)];
const t = (en: string, bn: string) => WORDS[langNow()].t(en, bn);

/** Light, unless dark was chosen in this browser. */
export type Theme = "light" | "dark";
const SHADE = "kh-admin-theme";
let theme: Theme | null = null;
const painters = new Set<() => void>();
const themeNow = (): Theme => {
  if (!theme) { let said: string | null = null; try { said = localStorage.getItem(SHADE); } catch { /* private mode */ } theme = said === "dark" ? "dark" : "light"; }
  return theme;
};
export function setTheme(next: Theme) { theme = next; try { localStorage.setItem(SHADE, next); } catch { /* private mode */ } painters.forEach((f) => f()); }
export const useTheme = () => useSyncExternalStore((fn) => { painters.add(fn); return () => { painters.delete(fn); }; }, themeNow, () => "light" as Theme);
/** Runs before anything is painted, so a dark page never flashes white first. */
export const FIRST_THEME = `try{if(localStorage.getItem("${SHADE}")==="dark")document.currentScript.parentNode.dataset.theme="dark"}catch{}`;

/** The only file through which the admin's screens talk to the server. */
export type Door = {
  me: AdminMe | null;
  /** Emails work, so new admins can sign up. */
  mail: boolean;
  /** Running on somebody's own computer: there is a demo admin, and emails are shown instead of sent. */
  local: boolean;
};
type Seen = { door: Door | null; trouble: string };

let seen: Seen = { door: null, trouble: "" }, begun = false;
const nothing: Seen = seen;
const listeners = new Set<() => void>();
const show = (next: Seen) => { seen = next; listeners.forEach((f) => f()); };
const setMe = (me: AdminMe | null) => { if (me) setWaiting(null); if (seen.door) show({ door: { ...seen.door, me }, trouble: "" }); };

export async function askAdmin(method: string, path: string, body?: unknown): Promise<any> {
  let r: Response;
  try { r = await fetch(`/api/admin/${path}`, { method, headers: { "accept-language": langNow(), ...(body === undefined ? {} : { "content-type": "application/json" }) }, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw new Error(t("No internet. Turn it on and try again.", "ইন্টারনেট পাওয়া যাচ্ছে না। নেট চালু করে আবার চেষ্টা করুন।")); }
  const data = await r.json().catch(() => null);
  if (!r.ok || !data) {
    if (data?.error?.code === "admin_only") setMe(null); // signed out, or the access was taken away
    throw new Error(data?.error?.message ?? t("This is not working right now. Try again a little later.", "এখন কাজ হচ্ছে না। একটু পরে আবার চেষ্টা করুন।"));
  }
  if (path !== "door" && "me" in data) setMe(data.me);
  return data;
}

export const look = () => askAdmin("GET", "door").then((d: Door) => show({ door: d, trouble: "" }), (e) => show({ door: null, trouble: e.message }));
/** Who is signed in as an admin in this browser. */
export function useDoor(): Seen {
  return useSyncExternalStore((fn) => {
    listeners.add(fn);
    if (!begun) { begun = true; queueMicrotask(look); }
    return () => { listeners.delete(fn); };
  }, () => seen, () => nothing);
}

/** Kept by the browser somebody signed up in, so that it can tell them what the owner decided. Gone once they are in. */
export type Waiting = { ticket: string; email: string; status: "pending" | "approved" | "rejected" };
const WAIT = "kh-admin-waiting", ASK_EVERY = 10_000;
let waiting: Waiting | null | undefined;
const watchers = new Set<() => void>();
const waitingNow = (): Waiting | null => {
  if (waiting === undefined) { waiting = null; try { const w = JSON.parse(localStorage.getItem(WAIT) ?? "null"); if (w?.ticket && w.email) waiting = w; } catch { /* private mode */ } }
  return waiting ?? null;
};
export function setWaiting(next: Waiting | null) {
  waiting = next;
  try { if (next) localStorage.setItem(WAIT, JSON.stringify(next)); else localStorage.removeItem(WAIT); } catch { /* private mode */ }
  watchers.forEach((f) => f());
}
/** The sign-up made in this browser, if there is one. While the owner has not decided, it asks again every few seconds. */
export function useWaiting(): Waiting | null {
  const w = useSyncExternalStore((fn) => { watchers.add(fn); return () => { watchers.delete(fn); }; }, waitingNow, () => null);
  const ticket = w?.ticket;
  useEffect(() => {
    if (!ticket) return;
    const ask = () => askAdmin("POST", "signup/status", { ticket }).then(({ status }) => {
      const now = waitingNow();
      if (now?.ticket === ticket && now.status !== status) setWaiting(status && { ...now, status });
    }, () => { /* asked again in a moment */ });
    const again = () => { if (document.visibilityState === "visible" && waitingNow()?.status === "pending") void ask(); };
    void ask();
    const timer = setInterval(again, ASK_EVERY);
    document.addEventListener("visibilitychange", again);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", again); };
  }, [ticket]);
  return w;
}

/** Something from the server for one screen. It is null while on its way; an answer to an older question is ignored. Asked again when the language changes. */
export function useAsk<T>(path: string) {
  const { lang } = useWords(), key = `${lang} ${path}`;
  const [got, setGot] = useState<{ key: string; data: T | null; trouble: string }>({ key: "", data: null, trouble: "" });
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let gone = false;
    askAdmin("GET", path).then((data) => { if (!gone) setGot({ key, data, trouble: "" }); }, (e) => { if (!gone) setGot({ key, data: null, trouble: e.message }); });
    return () => { gone = true; };
  }, [path, key, again]);
  // While the next page is on its way the last one stays, a little faded.
  return { data: got.data, trouble: got.key === key ? got.trouble : "", old: got.key !== key, reload: () => setAgain((n) => n + 1) };
}
