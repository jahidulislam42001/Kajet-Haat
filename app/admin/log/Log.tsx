"use client";
import type { AdminDid, Page } from "@/lib/admin-types";
import { useAsk, useWords } from "@/lib/admin";
import { Broken, Did, Head, Pages } from "@/components/admin/Bits";
import { useLook } from "@/components/admin/List";

export function Log() {
  const { t } = useWords();
  const { page, go } = useLook();
  const { data, trouble, reload } = useAsk<Page<AdminDid>>(`log?page=${page}`);
  if (trouble) return <Broken text={trouble} retry={reload} />;
  return (
    <section className="page desk">
      <Head title={t("Activity log", "কাজের লগ")} about={t("Everything admins did, newest first. Nobody can delete it.", "অ্যাডমিনরা যা যা করেছেন, নতুনটা আগে। এটা কেউ মুছতে পারেন না।")} />
      {!data ? <p className="box none" role="status">{t("Loading…", "খুঁজছি…")}</p> : data.items.length ? <ul className="rows">{data.items.map((l) => <Did key={l.id} l={l} />)}</ul> : <p className="box none">{t("Nothing written yet.", "এখনো কিছু লেখা নেই।")}</p>}
      {data && <Pages page={data.page} pages={data.pages} go={(n) => { go({ page: String(n) }); window.scrollTo(0, 0); }} />}
    </section>
  );
}
