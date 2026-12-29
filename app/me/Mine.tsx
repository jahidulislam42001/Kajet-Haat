"use client";
import Link from "next/link";
import { useState } from "react";
import { forgetMe, signOut, useAct, useLive, useStore, type State } from "@/lib/store";
import type { Job } from "@/lib/types";
import { tradeById } from "@/lib/trades";
import { showPhone, toBnDigits } from "@/lib/phone";
import { DAY, taka } from "@/lib/words";
import { Face, Icon } from "@/components/Icons";
import { Portrait } from "@/components/Portrait";
import { NoNet } from "@/components/Shell";
import { Thing } from "@/components/Thing";

const said = (j: Job) =>
  j.status === "open" ? "উত্তরের অপেক্ষায়" : j.status === "accepted" ? `${DAY[j.day]} আসবেন`
    : j.status === "cancelled" ? (j.stopped ? "কাজের হাট বন্ধ করেছে" : "বাতিল") : j.status === "missed" ? "কেউ আসতে পারেননি" : j.paid ? `${taka(j.paid)} দিয়েছেন` : "শেষ";

export function Mine() {
  const s = useStore();
  useLive(s?.jobs.some((j) => j.status === "open" || j.status === "accepted") ? 8000 : 0);
  if (!s) return <section className="page narrow" aria-busy="true" />;
  if (s.offline && !s.phone) return <NoNet />;
  if (!s.jobs.length) return (
    <section className="page narrow empty">
      <div className="empty-art"><Thing id="plumber" size={96} /><Thing id="electrician" size={120} /><Thing id="carpenter" size={96} /></div>
      <h1>এখনো কাউকে ডাকেননি</h1><p>বাসায় কিছু নষ্ট হলে ছবিতে চাপ দিন।</p><Link className="btn main" href="/">কাজের লোক খুঁজুন</Link>
      {s.phone ? <Account s={s} /> : <Link className="textlink" href="/login?to=/me">আগে নম্বর দিয়েছেন? এখানে ঢুকুন</Link>}
    </section>
  );
  return (
    <section className="page narrow">
      <h1>আমার ডাকা কাজ</h1>
      <ul className="jobs">
        {s.jobs.map((j) => {
          const w = j.worker ?? j.asked;
          const t = tradeById(j.trade)!;
          const live = j.status === "open" || j.status === "accepted";
          return (
            <li key={j.id} data-live={live || undefined}>
              <Link href={`/job/${j.id}`} className="job-line">
                <span className="job-face" style={{ background: t.color }}>{w ? <Portrait look={w.look} photo={w.photo} /> : <Thing id={j.trade} />}</span>
                <span className="job-words"><b>{w?.name ?? t.bn}</b><span>{w ? t.bn : "যে আগে পারবেন"}</span><span className="state">{said(j)}</span></span>
                {j.mood ? <Face mood={j.mood} size={40} /> : <span className="turn"><Icon name="back" /></span>}
              </Link>
              {j.status === "done" && w && !w.gone && j.mood !== 1 && <Link className="btn plain small" href={`/hire/${j.trade}?w=${w.id}`}>আবার ডাকুন</Link>}
            </li>
          );
        })}
      </ul>
      <Account s={s} />
    </section>
  );
}

/** Who is signed in on this phone, and how to leave. */
function Account({ s }: { s: State }) {
  const [sure, setSure] = useState(false);
  const { act, busy, trouble } = useAct();
  if (!s.phone) return null;
  return (
    <div className="account">
      <p className="soft">{s.name}, {toBnDigits(showPhone(s.phone))}</p>
      {trouble && <p className="warn" role="alert">{trouble}</p>}
      {sure
        ? <div className="really"><p>আপনার নাম, নম্বর, ছবি আর ঠিকানা একেবারে মুছে যাবে। আর ফেরত পাবেন না।</p><button type="button" className="btn plain small" onClick={() => setSure(false)}>থাক</button><button type="button" className="btn stop small" disabled={busy} onClick={() => act(forgetMe)}>মুছে ফেলুন</button></div>
        : <><button type="button" className="textlink" disabled={busy} onClick={() => act(signOut)}>এই ফোন থেকে বের হন</button><button type="button" className="textlink" onClick={() => setSure(true)}>আমার সব তথ্য মুছুন</button></>}
    </div>
  );
}
