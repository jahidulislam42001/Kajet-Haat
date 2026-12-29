"use client";
import Link from "next/link";
import { useState } from "react";
import { areaById } from "@/lib/areas";
import { cancelJob, finishJob, rateJob, useAct, useLive, useStore } from "@/lib/store";
import { tradeById } from "@/lib/trades";
import { DAY, firstName, of, taka } from "@/lib/words";
import { Notes } from "@/components/Forms";
import { Face, Icon } from "@/components/Icons";
import { Skyline } from "@/components/House";
import { Portrait } from "@/components/Portrait";
import { NoNet } from "@/components/Shell";
import { Thing } from "@/components/Thing";
import { Speak } from "@/components/Voice";

const MOODS = [{ mood: 3, text: "খুশি" }, { mood: 2, text: "চলে" }, { mood: 1, text: "খুশি না" }] as const;

export function JobLive({ id }: { id: string }) {
  const s = useStore();
  const j = s?.jobs.find((x) => x.id === id);
  const [paying, setPaying] = useState(false);
  const [money, setMoney] = useState(0);
  const [sure, setSure] = useState(false);

  const open = j?.status === "open";
  useLive(open ? 4000 : j?.status === "accepted" ? 15_000 : 0);
  const { act, busy, trouble } = useAct();
  const warn = trouble && <p className="warn" role="alert">{trouble}</p>;

  if (!s) return <section className="page narrow" aria-busy="true" />;
  if (!j && s.offline) return <NoNet />;
  if (!j) return <section className="page narrow empty"><h1>কাজটা পাওয়া গেল না</h1><p>আপনার ডাকা কাজগুলো তালিকায় আছে।</p><Link className="btn main" href="/me">আমার ডাকা কাজ</Link></section>;

  const trade = tradeById(j.trade)!;
  const { worker: w, asked } = j;
  const place = `${j.address}, ${areaById(j.area)?.bn}`;

  if (j.status === "cancelled") return (
    <section className="page narrow empty"><Thing id={j.trade} size={120} />{j.stopped ? <><h1>কাজের হাট এই ডাকটা বন্ধ করেছে</h1><p>কারণ: {j.stopped}</p></> : <><h1>এই ডাকটা বাতিল হয়েছে</h1><p>দরকার হলে আবার ডাকুন।</p></>}<Link className="btn main" href={`/find/${j.trade}`}>আবার খুঁজুন</Link></section>
  );

  if (j.status === "missed") return (
    <section className="page narrow empty">
      {asked ? <Portrait look={asked.look} photo={asked.photo} className="big-face" /> : <Thing id={j.trade} size={120} />}
      <h1>{asked ? `${firstName(asked.name)} এখন আসতে পারবেন না` : "এখন কাউকে পাওয়া গেল না"}</h1><p>চিন্তা নেই, অন্য কাউকে ডাকুন।</p>
      <Link className="btn main" href={`/find/${j.trade}`}>অন্য কাউকে খুঁজুন</Link>
    </section>
  );

  if (open) return (
    <section className="live">
      <Skyline />
      <div className="calling"><i /><i /><i />{asked ? <Portrait look={asked.look} photo={asked.photo} /> : <Thing id={j.trade} />}</div>
      <h1>{asked ? `${firstName(asked.name)}কে খবর দেওয়া হয়েছে` : "কাছের সবাইকে খবর দেওয়া হয়েছে"}</h1>
      <p role="status">হ্যাঁ বললেই এখানে দেখাবে।</p>
      {warn}
      <button type="button" className="btn plain" disabled={busy} onClick={() => act(() => cancelJob(id))}>ডাক বাতিল করুন</button>
    </section>
  );

  if (!w) return null;
  const name = firstName(w.name);

  if (j.status === "accepted" && paying) return (
    <section className="page narrow center">
      <h1>{name}কে কত টাকা দিলেন?</h1>
      <Notes value={money} onChange={setMoney} />
      {warn}
      <button type="button" className="btn main" disabled={!money || busy} onClick={() => act(() => finishJob(id, money))}>টাকা দিয়েছি</button>
      <button type="button" className="textlink" onClick={() => setPaying(false)}>কাজ এখনো শেষ হয়নি</button>
    </section>
  );

  if (j.status === "accepted") return (
    <>
      <section className="arrive">
        <Skyline />
        <h1>{j.day === "now" ? `${name} আসছেন` : `${name} ${DAY[j.day]} আসবেন`}</h1>
        <div className={j.day === "now" ? "road" : "road still"} aria-hidden="true">
          <div className="road-line" />
          <span className="road-end"><Icon name="home" size={32} /></span>
          <div className="traveller"><Portrait look={w.look} photo={w.photo} /></div>
        </div>
      </section>
      <section className="page narrow job-page">
        <div className="contact">
          <Portrait look={w.look} photo={w.photo} />
          <div><h2>{w.name}{w.sample && <span className="tag">নমুনা</span>}</h2><p>{trade.bn}</p></div>
          <Speak text={`${w.name} আসছেন। আসার খরচ ${j.fee} টাকা।${w.phone ? " কথা বলতে সবুজ বোতামে চাপ দিন।" : ""}`} />
        </div>
        {w.phone
          ? <a className="btn main" href={`tel:${w.phone}`}><Icon name="phone" />ফোন করুন</a>
          : <p className="tip">{name} একজন নমুনা মিস্ত্রি। সত্যি কেউ আসবেন না, ফোনও যাবে না।</p>}
        <dl className="facts">
          <div><dt>কোথায়</dt><dd>{place}</dd></div>
          <div><dt>কখন</dt><dd>{DAY[j.day]}</dd></div>
          <div><dt>আসার খরচ</dt><dd>{taka(j.fee ?? 0)}</dd></div>
          {j.note && <div><dt>{trade.askBn ? "কাজ" : "সমস্যা"}</dt><dd>{j.note}</dd></div>}
        </dl>
        {j.voice && <audio controls src={j.voice} />}
        <button type="button" className="btn sun" onClick={() => setPaying(true)}><Icon name="check" />কাজ শেষ হয়েছে</button>
        {sure
          ? <div className="really"><p>সত্যিই {name}কে আসতে মানা করবেন?</p><button type="button" className="btn plain small" onClick={() => setSure(false)}>না, আসুক</button><button type="button" className="btn stop small" disabled={busy} onClick={() => act(() => cancelJob(id))}>হ্যাঁ, মানা করুন</button></div>
          : <button type="button" className="textlink" onClick={() => setSure(true)}>আসতে মানা করুন</button>}
        {warn}
      </section>
    </>
  );

  if (!j.mood) return (
    <section className="page narrow center">
      <Portrait look={w.look} photo={w.photo} className="big-face" />
      <div className="line mid"><h1>{of(name)} কাজে আপনি খুশি?</h1><Speak text={`${of(name)} কাজে আপনি খুশি? একটা মুখে চাপ দিন।`} /></div>
      <div className="moods">{MOODS.map((m) => <button type="button" key={m.mood} disabled={busy} onClick={() => act(() => rateJob(id, m.mood))}><Face mood={m.mood} />{m.text}</button>)}</div>
      {warn}
    </section>
  );

  return (
    <section className="page narrow center">
      <div className="thanks"><Portrait look={w.look} photo={w.photo} /><Face mood={j.mood} size={72} /></div>
      <h1>{j.mood === 1 ? "জানানোর জন্য ধন্যবাদ" : "কাজ শেষ, ধন্যবাদ!"}</h1>
      <p>{j.mood === 1 ? "আপনার কথা অন্যদের ভালো মিস্ত্রি বেছে নিতে সাহায্য করবে।" : j.paid ? `${name}কে আপনি ${taka(j.paid)} দিয়েছেন।` : "আপনার মতামত অন্যদের কাজে লাগবে।"}</p>
      {j.mood === 1 || w.gone
        ? <Link className="btn main" href={`/find/${j.trade}`}>অন্য কাউকে খুঁজুন</Link>
        : <Link className="btn main" href={`/hire/${j.trade}?w=${w.id}`}>{name}কে আবার ডাকুন</Link>}
      <Link className="textlink" href="/">হোমে যান</Link>
    </section>
  );
}
