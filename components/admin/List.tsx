"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Page } from "@/lib/admin-types";
import { askAdmin, useAsk, useWords } from "@/lib/admin";
import { useAct } from "@/lib/store";
import { Icon } from "../Icons";
import { Broken, Chips, Pages, Sheet, Warn, type Pick } from "./Bits";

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
    <label className="find"><Icon name="search" /><span className="sr">{t("Search", "খুঁজুন")}</span>
      <input type="search" value={text} placeholder={hint} maxLength={80} onChange={(e) => setText(e.target.value)} />
    </label>
  );
}

export type Change = (what: string, body?: object) => Promise<boolean>;
/** A list to search and narrow down. Tapping a line opens everything about it, with what can be done. */
export function List<T extends { id: string }, P extends Page<T> = Page<T>>({ name, title, count, hint, shows, heads, line, detail, label }: {
  name: "people" | "jobs"; title: string; count: (page: P) => string; hint: string; shows: Pick[]; /** Over the columns, where there is room for them. */ heads: string[];
  line: (x: T) => React.ReactNode; detail: (x: T, change: Change, busy: boolean) => React.ReactNode; label: (x: T) => string;
}) {
  const { t } = useWords();
  const { q, show, page, go } = useLook();
  const { data, trouble, old, reload } = useAsk<P>(`${name}?${new URLSearchParams({ q, show: show || "all", page: String(page) })}`);
  const [open, setOpen] = useState<T | null>(null);
  const { act, busy, trouble: failed, clear } = useAct();
  const change: Change = (what, body = {}) => act(async () => {
    const r = await askAdmin("POST", `${name}/${open!.id}/${what}`, body);
    setOpen(r.item ?? null); reload();
  });
  return (
    <section className="page desk">
      <div className="line"><h1>{title}</h1>{data && <p className="soft" role="status">{count(data)}</p>}</div>
      <Search q={q} hint={hint} onSearch={(text) => go({ q: text, page: "" })} />
      <Chips label={t("What to show", "কোনগুলো দেখাব")} all={shows} now={show} onPick={(id) => go({ show: id, page: "" })} />
      {trouble ? <Broken text={trouble} retry={reload} /> : !data ? <p role="status">{t("Loading…", "খুঁজছি…")}</p> : (
        <>
          <div className="box list">{data.items.length
            ? <><div className="heads" aria-hidden="true">{heads.map((h) => <span key={h}>{h}</span>)}</div><ul className="ledger wide" data-old={old || undefined}>{data.items.map((x) => <li key={x.id}><button type="button" className="entry" onClick={() => { clear(); setOpen(x); }}>{line(x)}<span className="turn"><Icon name="back" /></span></button></li>)}</ul></>
            : <p className="none">{q ? t("Nothing was found. Try something else.", "কিছু পাওয়া গেল না। অন্য কিছু লিখে দেখুন।") : t("Nothing here right now.", "এখানে এখন কিছু নেই।")}</p>}</div>
          <Pages page={data.page} pages={data.pages} go={(n) => { go({ page: String(n) }); window.scrollTo(0, 0); }} />
        </>
      )}
      {open && <Sheet key={open.id} label={label(open)} onClose={() => setOpen(null)}><Warn>{failed}</Warn>{detail(open, change, busy)}</Sheet>}
    </section>
  );
}
