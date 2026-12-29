"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Page } from "@/lib/admin-types";
import { askAdmin, useAsk, useWords } from "@/lib/admin";
import { useAct } from "@/lib/store";
import { Broken, Head, Pages, Sheet, Warn } from "./Bits";
import { say } from "./Menu";
import { Sign } from "./Sign";

/** What is being looked at is kept in the address, so going back and sharing a link both work. */
export function useLook() {
  const router = useRouter(), now = useSearchParams();
  const go = (change: Record<string, string>) => {
    const next = new URLSearchParams(now);
    for (const [k, v] of Object.entries(change)) if (v) next.set(k, v); else next.delete(k);
    router.replace(`?${next}`, { scroll: false });
  };
  return { q: now.get("q") ?? "", show: now.get("show") ?? "", page: Number(now.get("page")) || 1, go };
}

export function Search({ q, hint, onSearch }: { q: string; hint: string; onSearch: (q: string) => void }) {
  const { t } = useWords();
  const [text, setText] = useState(q);
  const [asked, setAsked] = useState(q);
  if (q !== asked) { setAsked(q); if (q !== text.trim()) setText(q); } // the address changed by itself: a link, or going back
  useEffect(() => {
    if (text.trim() === asked) return;
    const soon = setTimeout(() => { setAsked(text.trim()); onSearch(text.trim()); }, 350);
    return () => clearTimeout(soon);
  });
  return (
    <label className="find"><Sign name="search" /><span className="sr">{t("Search", "খুঁজুন")}</span>
      <input type="search" value={text} placeholder={hint} maxLength={80} onChange={(e) => setText(e.target.value)} />
    </label>
  );
}

/** What can be done with one of them, from its row or from its own sheet. */
export type Tools = {
  /** Opens everything about it, or straight at one thing, such as "ban". */ open: (view?: string) => void;
  /** Tells the server, then says it in the corner. False when it did not work. */ change: (what: string, said: string, body?: object) => Promise<boolean>;
  busy: boolean;
};
/** A list to search and narrow down. Every row carries its own buttons, and its name opens everything about it. */
export function List<T extends { id: string }, P extends Page<T> = Page<T>>({ name, title, about, count, hint, shows, row, detail, label }: {
  name: "people" | "jobs" | "contacts"; title: string; about: string; count: (page: P) => string; hint: string; shows: [id: string, text: string][];
  row: (x: T, tools: Tools) => React.ReactNode; detail: (x: T, tools: Tools, view: string) => React.ReactNode; label: (x: T) => string;
}) {
  const { t } = useWords();
  const { q, show, page, go } = useLook();
  const { data, trouble, old, reload } = useAsk<P>(`${name}?${new URLSearchParams({ q, show: show || "all", page: String(page) })}`);
  const [on, setOn] = useState<{ x: T; view: string; /** Straight from a row to one thing, such as "ban": back to the list when that is over. */ quick?: boolean } | null>(null);
  const { act, busy, trouble: failed, clear } = useAct();
  const tools = (x: T, inSheet: boolean): Tools => ({
    busy, open: (view = "") => { clear(); setOn(inSheet && on?.quick ? null : { x, view, quick: !inSheet && view !== "" }); },
    change: async (what, said, body = {}) => {
      let trouble = "";
      const ok = await act(async () => {
        try { const r = await askAdmin("POST", `${name}/${x.id}/${what}`, body); setOn(inSheet && !on?.quick && r.item ? { x: r.item, view: "" } : null); reload(); }
        catch (e) { trouble = (e as Error).message; throw e; }
      });
      if (ok) say(said); else if (!inSheet) say(trouble, true); // a sheet shows it by itself
      return ok;
    },
  });
  return (
    <section className="page desk">
      <Head title={title} about={about} />
      <div className="tools"><Search q={q} hint={hint} onSearch={(text) => go({ q: text, page: "" })} />
        <select className="pick" aria-label={t("What to show", "কোনগুলো দেখাব")} value={shows.some(([id]) => id === show) ? show : ""} onChange={(e) => go({ show: e.target.value, page: "" })}>{shows.map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select>
        <p className="tools-count" role="status">{data && count(data)}</p></div>
      {trouble ? <Broken text={trouble} retry={reload} /> : !data ? <p className="box none" role="status">{t("Loading…", "খুঁজছি…")}</p> : (
        <>
          {data.items.length ? <ul className="rows" data-old={old || undefined}>{data.items.map((x) => <li key={x.id} className="row">{row(x, tools(x, false))}</li>)}</ul>
            : <p className="box none">{q ? t("Nothing was found. Try something else.", "কিছু পাওয়া গেল না। অন্য কিছু লিখে দেখুন।") : t("Nothing here right now.", "এখানে এখন কিছু নেই।")}</p>}
          <Pages page={data.page} pages={data.pages} go={(n) => { go({ page: String(n) }); window.scrollTo(0, 0); }} />
        </>
      )}
      {on && <Sheet key={on.x.id} label={label(on.x)} onClose={() => setOn(null)}><Warn>{failed}</Warn>{detail(on.x, tools(on.x, true), on.view)}</Sheet>}
    </section>
  );
}
/** The words of a row. The whole row opens the sheet, through the name. On a wide screen they stand in columns. */
export function RowWords({ name, marks, onOpen, children }: { name: React.ReactNode; marks?: React.ReactNode; onOpen: () => void; children: React.ReactNode }) {
  return <div className="row-words"><h2><button type="button" className="row-name" onClick={onOpen}>{name}</button></h2><div className="marks">{marks}</div>{children}</div>;
}
