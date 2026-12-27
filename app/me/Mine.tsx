"use client";
import Link from "next/link";
import { useState } from "react";
import { workerById } from "@/lib/people";
import { forgetMe, useStore, type Job } from "@/lib/store";
import { tradeById } from "@/lib/trades";
import { showPhone, toBnDigits } from "@/lib/phone";
import { DAY, taka } from "@/lib/words";
import { Face, Icon } from "@/components/Icons";
import { Portrait } from "@/components/Portrait";
import { Thing } from "@/components/Thing";

const said = (j: Job) =>
  j.status === "open" ? "উত্তরের অপেক্ষায়" : j.status === "accepted" ? `${DAY[j.day]} আসবেন`
    : j.status === "cancelled" ? "বাতিল" : j.paid ? `${taka(j.paid)} দিয়েছেন` : "শেষ";

export function Mine() {
  const s = useStore();
  const [sure, setSure] = useState(false);
  if (!s) return <section className="page narrow" aria-busy="true" />;
  if (!s.jobs.length) return (
    <section className="page narrow empty">
      <div className="empty-art"><Thing id="plumber" size={96} /><Thing id="electrician" size={120} /><Thing id="carpenter" size={96} /></div>
      <h1>এখনো কাউকে ডাকেননি</h1><p>বাসায় কিছু নষ্ট হলে ছবিতে চাপ দিন।</p><Link className="btn rani" href="/">কাজের লোক খুঁজুন</Link>
    </section>
  );
  return (
    <section className="page narrow">
      <h1>আমার ডাকা কাজ</h1>
      <ul className="jobs">
        {s.jobs.map((j) => {
          const w = workerById(j.workerId ?? j.askedId);
          const t = tradeById(j.trade)!;
          const live = j.status === "open" || j.status === "accepted";
          return (
            <li key={j.id} data-live={live || undefined}>
              <Link href={`/job/${j.id}`} className="job-line">
                <span className="job-face" style={{ background: t.color }}>{w ? <Portrait look={w.look} /> : <Thing id={j.trade} />}</span>
                <span className="job-words"><b>{w?.name ?? t.bn}</b><span>{w ? t.bn : "যে আগে পারবেন"}</span><span className="state">{said(j)}</span></span>
                {j.mood ? <Face mood={j.mood} size={40} /> : <span className="turn"><Icon name="back" /></span>}
              </Link>
              {j.status === "done" && w && j.mood !== 1 && <Link className="btn plain small" href={`/hire/${j.trade}?w=${w.id}`}>আবার ডাকুন</Link>}
            </li>
          );
        })}
      </ul>
      {s.phone && <p className="soft">{s.name}, {toBnDigits(showPhone(s.phone))}</p>}
      {sure
        ? <div className="really"><p>নাম, নম্বর আর সব কাজের হিসাব এই ফোন থেকে মুছে যাবে।</p><button type="button" className="btn plain small" onClick={() => setSure(false)}>থাক</button><button type="button" className="btn stop small" onClick={() => { forgetMe(); setSure(false); }}>মুছে ফেলুন</button></div>
        : <button type="button" className="textlink" onClick={() => setSure(true)}>আমার সব তথ্য মুছুন</button>}
    </section>
  );
}
