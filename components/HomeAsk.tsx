"use client";
import Link from "next/link";
import { useState } from "react";
import { matchTrades, tradeById } from "@/lib/trades";
import { useLive, useStore } from "@/lib/store";
import { DAY, firstName } from "@/lib/words";
import { MicButton } from "./Voice";
import { Portrait } from "./Portrait";
import { Thing } from "./Thing";
import { Icon } from "./Icons";

/** Say or type the problem; the right kind of worker appears straight away. */
export function HomeAsk() {
  const [text, setText] = useState("");
  const found = matchTrades(text).slice(0, 3);
  return (
    <div className="home-ask">
      <div className="talkbox big">
        <input value={text} onChange={(e) => setText(e.target.value)} aria-label="কী সমস্যা, লিখুন" placeholder="অথবা এখানে লিখুন" maxLength={120} />
        <MicButton label="সমস্যাটা মুখে বলুন" onText={setText} />
      </div>
      <div aria-live="polite">
        {found.length > 0 && (
          <ul className="found">{found.map((id) => {
            const t = tradeById(id)!;
            return <li key={id}><Link href={`/find/${id}`} style={{ background: t.color }}><Thing id={id} size={52} />{t.bn}</Link></li>;
          })}</ul>
        )}
        {text.trim().length > 2 && !found.length && <p>বুঝতে পারিনি। ছবি থেকে বেছে নিন।</p>}
      </div>
    </div>
  );
}

/** Shown on the home page while somebody is on the way. */
export function OnTheWay() {
  const s = useStore();
  useLive(s?.jobs.some((x) => x.status === "open") ? 8000 : 0);
  const j = s?.jobs.find((x) => x.status === "accepted" || x.status === "open");
  if (!j) return null;
  const w = j.worker;
  return (
    <Link href={`/job/${j.id}`} className="ontheway">
      {w ? <Portrait look={w.look} photo={w.photo} className="face" /> : <Thing id={j.trade} size={48} />}
      <b>{w ? j.day === "now" ? `${firstName(w.name)} আপনার কাজে আসছেন` : `${firstName(w.name)} ${DAY[j.day]} আসবেন` : `${tradeById(j.trade)!.bn} খুঁজছি`}</b>
      <span>দেখুন <Icon name="back" size={20} /></span>
    </Link>
  );
}
