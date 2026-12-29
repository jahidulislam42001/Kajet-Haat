"use client";
import type { AdminDid, Page } from "@/lib/admin-types";
import { useAsk, useWords } from "@/lib/admin";
import { Broken, Did, Pages } from "@/components/admin/Bits";
import { useLook } from "@/components/admin/List";

export function Log() {
  const { t } = useWords();
  const { page, go } = useLook();
  const { data, trouble, reload } = useAsk<Page<AdminDid>>(`log?page=${page}`);
  if (trouble) return <Broken text={trouble} retry={reload} />;
  return (
    <section className="page desk">
      <h1>{t("Who did what", "কে কী করেছেন")}</h1><p>{t("Everything admins do is written here, newest first. Nobody can delete it.", "অ্যাডমিনদের সব কাজ এখানে লেখা থাকে, নতুনটা আগে। এটা কেউ মুছতে পারেন না।")}</p>
      {!data ? <p role="status">{t("Loading…", "খুঁজছি…")}</p> : data.items.length ? <ul className="dids box log">{data.items.map((l) => <Did key={l.id} l={l} />)}</ul> : <p className="none">{t("Nothing written yet.", "এখনো কিছু লেখা নেই।")}</p>}
      {data && <Pages page={data.page} pages={data.pages} go={(n) => { go({ page: String(n) }); window.scrollTo(0, 0); }} />}
    </section>
  );
}
