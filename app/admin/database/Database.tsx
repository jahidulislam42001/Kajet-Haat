"use client";
import { useState } from "react";
import type { Row, Rows, Shelves } from "@/lib/admin-types";
import { askAdmin, useAsk, useWords } from "@/lib/admin";
import { toEnDigits } from "@/lib/phone";
import { useAct } from "@/lib/store";
import { Broken, Facts, Pages, Sheet, Sure, Warn } from "@/components/admin/Bits";
import { Search, useLook } from "@/components/admin/List";
import { Icon } from "@/components/Icons";

const MB = 1024 * 1024, FREE = 512; // what MongoDB Atlas gives on its free plan
const NAMED = ["people", "jobs", "files", "admins"];

/** Everything that is kept, in words. Anything can be deleted here except what is still in use. */
export function Database() {
  const { t, num, digits, shelf: nameOf } = useWords();
  const { q, show, page, go } = useLook();
  const shelf = show || "people";
  const all = useAsk<Shelves>("records");
  const { data, trouble, old, reload } = useAsk<Rows>(`records/${shelf}?${new URLSearchParams({ q, page: String(page) })}`);
  const [open, setOpen] = useState<Row | "all" | null>(null);
  const { act, busy, trouble: failed, clear } = useAct();
  const name = nameOf(shelf);
  const remove = (body: object) => act(async () => { await askAdmin("POST", `records/${shelf}`, body); setOpen(null); reload(); all.reload(); });
  if (all.trouble || trouble) return <Broken text={all.trouble || trouble} retry={() => { all.reload(); reload(); }} />;
  const used = all.data?.used == null ? null : all.data.used / MB;
  return (
    <section className="page desk">
      <h1>{t("Database", "ডাটাবেজ")}</h1>
      {used !== null && <p className="room"><span>{t("", `ফ্রি প্ল্যানের ${num(FREE)} MB জায়গার `)}<b>{used < 0.1 ? t("Less than 0.1 MB", "০.১ MB-এর কম") : `${digits(used.toFixed(1))} MB`}</b>{t(` of the free plan’s ${num(FREE)} MB is used.`, " ভরেছে।")}</span><meter min={0} max={FREE} high={FREE * 0.8} value={used} aria-label={t("Space used", "ভরা জায়গা")} /></p>}
      <div className="chips" role="group" aria-label={t("What to show", "কী দেখাব")}>{all.data?.shelves.map((s) => <button type="button" key={s.id} aria-pressed={s.id === shelf} onClick={() => go({ show: s.id, q: "", page: "" })}>{nameOf(s.id)} <small>{num(s.count)}</small></button>)}</div>
      <Search key={shelf} q={q} hint={NAMED.includes(shelf) ? t("Search by name", "নাম দিয়ে খুঁজুন") : t("Search by whose it is", "কার, তার নাম দিয়ে খুঁজুন")} onSearch={(text) => go({ q: text, page: "" })} />
      {!data ? <p role="status">{t("Loading…", "খুঁজছি…")}</p> : (
        <>
          <p className="soft">{t("Never shown, not even here:", "এখানেও দেখানো হয় না:")} {data.hidden.join(", ")}{t(".", "।")}</p>
          {data.items.length
            ? <ul className="ledger" data-old={old || undefined}>{data.items.map((r) => <li key={r.id}><button type="button" className="entry" onClick={() => { clear(); setOpen(r); }}><span className="entry-words"><b>{r.title}</b>{r.lines.slice(0, 2).map(([k, v]) => <span key={k}>{k}: {v}</span>)}</span><span className="turn"><Icon name="back" /></span></button></li>)}</ul>
            : <p className="none">{q ? t("Nothing found with this name.", "এই নামে কিছু পাওয়া গেল না।") : t("Nothing here right now.", "এখানে এখন কিছু নেই।")}</p>}
          <Pages page={data.page} pages={data.pages} go={(n) => { go({ page: String(n) }); window.scrollTo(0, 0); }} />
          {data.free > 0 && !q && <button type="button" className="textlink danger" onClick={() => { clear(); setOpen("all"); }}>{t(`Delete all “${name}”`, `“${name}” সব মুছুন`)}</button>}
        </>
      )}
      {open === "all" && data && (
        <Sheet label={t("Delete all", "সব মুছুন")} onClose={() => setOpen(null)}><Warn>{failed}</Warn>
          <Sure title={t(`Delete ${num(data.free)} from “${name}”?`, `“${name}” থেকে ${num(data.free)}টা মুছবেন?`)} note={t("Everything will be deleted at once, with its photos and voice messages. It cannot be brought back. Jobs under way and your own account will stay.", "একবারে সব মুছে যাবে, সাথে এদের ছবি আর কথাও। আর ফেরত আসবে না। চলতি কাজ আর আপনার নিজের অ্যাকাউন্ট থেকে যাবে।")} label={t(`To confirm, type the number: ${num(data.free)}`, `নিশ্চিত হলে সংখ্যাটা লিখুন: ${num(data.free)}`)}
            right={(typed) => toEnDigits(typed).replace(/\D/g, "") === String(data.free)} button={t("Delete all", "সব মুছে ফেলুন")} busy={busy} onBack={() => setOpen(null)} onSend={(typed) => void remove({ all: true, count: typed.replace(/[,\s]/g, "") })} />
        </Sheet>
      )}
      {open && open !== "all" && (
        <Sheet label={open.title} onClose={() => setOpen(null)}><h2>{open.title}</h2><Warn>{failed}</Warn><Facts rows={open.lines} />
          {open.kept ? <p className="tip">{open.kept}</p> : <Drop key={open.id} busy={busy} onSend={() => void remove({ id: open.id })} />}
        </Sheet>
      )}
    </section>
  );
}
function Drop({ busy, onSend }: { busy: boolean; onSend: () => void }) {
  const { t } = useWords();
  const [sure, setSure] = useState(false);
  return sure
    ? <div className="really"><p>{t("This will be deleted for good, with everything that belongs to it.", "একেবারে মুছে যাবে, আর ফেরত আসবে না। এর সাথে জড়ানো জিনিসও মুছে যাবে।")}</p><button type="button" className="btn plain small" onClick={() => setSure(false)}>{t("Cancel", "থাক")}</button><button type="button" className="btn stop small" disabled={busy} onClick={onSend}>{t("Delete", "মুছে ফেলুন")}</button></div>
    : <div className="doings"><button type="button" className="btn plain small danger" onClick={() => setSure(true)}>{t("Delete", "মুছে ফেলুন")}</button></div>;
}
