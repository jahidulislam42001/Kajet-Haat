"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { areaById } from "@/lib/areas";
import { workerById } from "@/lib/people";
import { cancelJob, finishJob, rateJob, sampleSaysYes, useStore } from "@/lib/store";
import { tradeById } from "@/lib/trades";
import { DAY, firstName, of, taka } from "@/lib/words";
import { Notes } from "@/components/Forms";
import { Face, Icon } from "@/components/Icons";
import { Portrait } from "@/components/Portrait";
import { Thing } from "@/components/Thing";
import { Speak } from "@/components/Voice";

const MOODS = [{ mood: 3, text: "খুশি" }, { mood: 2, text: "চলে" }, { mood: 1, text: "খুশি না" }] as const;

export function JobLive({ id }: { id: string }) {
  const s = useStore();
  const j = s?.jobs.find((x) => x.id === id);
  const [calling, setCalling] = useState(false);
  const [paying, setPaying] = useState(false);
  const [money, setMoney] = useState(0);
  const [sure, setSure] = useState(false);

  const open = j?.status === "open";
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => sampleSaysYes(id), 6000);
    return () => clearTimeout(t);
  }, [open, id]);

  if (!s) return <section className="page narrow" aria-busy="true" />;
  if (!j) return <section className="page narrow empty"><h1>কাজটা পাওয়া গেল না</h1><p>এই ফোন থেকে ডাকা কাজগুলো তালিকায় আছে।</p><Link className="btn rani" href="/me">আমার ডাকা কাজ</Link></section>;

  const trade = tradeById(j.trade)!;
  const w = workerById(j.workerId);
  const asked = workerById(j.askedId);
  const place = `${j.address}, ${areaById(j.area)?.bn}`;

  if (j.status === "cancelled") return (
    <section className="page narrow empty"><Thing id={j.trade} size={120} /><h1>এই ডাকটা বাতিল হয়েছে</h1><p>দরকার হলে আবার ডাকুন।</p><Link className="btn rani" href={`/find/${j.trade}`}>আবার খুঁজুন</Link></section>
  );

  if (open) return (
    <section className="live" style={{ background: trade.color }}>
      <div className="calling"><i /><i /><i />{asked ? <Portrait look={asked.look} /> : <Thing id={j.trade} />}</div>
      <h1>{asked ? `${firstName(asked.name)}কে খবর দেওয়া হয়েছে` : "কাছের সবাইকে খবর দেওয়া হয়েছে"}</h1>
      <p role="status">হ্যাঁ বললেই এখানে দেখাবে।</p>
      <button type="button" className="btn plain" onClick={() => cancelJob(id)}>ডাক বাতিল করুন</button>
    </section>
  );

  if (!w) return null;
  const name = firstName(w.name);

  if (j.status === "accepted" && paying) return (
    <section className="page narrow center">
      <h1>{name}কে কত টাকা দিলেন?</h1>
      <Notes value={money} onChange={setMoney} />
      <button type="button" className="btn go" disabled={!money} onClick={() => finishJob(id, money)}>টাকা দিয়েছি</button>
      <button type="button" className="textlink" onClick={() => setPaying(false)}>কাজ এখনো শেষ হয়নি</button>
    </section>
  );

  if (j.status === "accepted") return (
    <>
      <section className="arrive" style={{ background: trade.color }}>
        <h1>{j.day === "now" ? `${name} আসছেন` : `${name} ${DAY[j.day]} আসবেন`}</h1>
        <div className={j.day === "now" ? "road" : "road still"} aria-hidden="true">
          <Thing id={j.trade} className="road-start" />
          <div className="road-line" />
          <div className="traveller"><Portrait look={w.look} /></div>
          <svg className="road-end" viewBox="0 0 100 100" fill="none" stroke="#221A57" strokeWidth="4" strokeLinejoin="round"><path d="M16 46h68v48H16z" fill="#fff" /><path d="M8 48L50 12l42 36z" fill="#DB1A6B" /><path d="M42 94V66h18v28" fill="#0B7F46" /><path d="M24 58h12v12H24zM66 58h12v12H66z" fill="#FFCB2E" /></svg>
        </div>
      </section>
      <section className="page narrow job-page">
        <div className="contact">
          <Portrait look={w.look} />
          <div><h2>{w.name}</h2><p>{trade.bn}</p></div>
          <Speak text={`${w.name} আসছেন। আসার খরচ ${w.fee} টাকা। কথা বলতে সবুজ বোতামে চাপ দিন।`} />
        </div>
        <button type="button" className="btn go" onClick={() => setCalling(true)}><Icon name="phone" />ফোন করুন</button>
        {calling && <p className="tip" role="status">{name} একজন নমুনা মিস্ত্রি, তাই ফোন যাবে না। আসল মিস্ত্রি হলে এখনই কল চলে যেত।</p>}
        <dl className="facts">
          <div><dt>কোথায়</dt><dd>{place}</dd></div>
          <div><dt>কখন</dt><dd>{DAY[j.day]}</dd></div>
          <div><dt>আসার খরচ</dt><dd>{taka(w.fee)}</dd></div>
          {j.note && <div><dt>সমস্যা</dt><dd>{j.note}</dd></div>}
        </dl>
        {j.voice && <audio controls src={j.voice} />}
        <button type="button" className="btn rani" onClick={() => setPaying(true)}><Icon name="check" />কাজ শেষ হয়েছে</button>
        {sure
          ? <div className="really"><p>সত্যিই {name}কে আসতে মানা করবেন?</p><button type="button" className="btn plain small" onClick={() => setSure(false)}>না, আসুক</button><button type="button" className="btn stop small" onClick={() => cancelJob(id)}>হ্যাঁ, মানা করুন</button></div>
          : <button type="button" className="textlink" onClick={() => setSure(true)}>আসতে মানা করুন</button>}
      </section>
    </>
  );

  if (!j.mood) return (
    <section className="page narrow center">
      <Portrait look={w.look} className="big-face" />
      <div className="line mid"><h1>{of(name)} কাজে আপনি খুশি?</h1><Speak text={`${of(name)} কাজে আপনি খুশি? একটা মুখে চাপ দিন।`} /></div>
      <div className="moods">{MOODS.map((m) => <button type="button" key={m.mood} onClick={() => rateJob(id, m.mood)}><Face mood={m.mood} />{m.text}</button>)}</div>
    </section>
  );

  return (
    <section className="page narrow center">
      <div className="thanks"><Portrait look={w.look} /><Face mood={j.mood} size={72} /></div>
      <h1>{j.mood === 1 ? "জানানোর জন্য ধন্যবাদ" : "কাজ শেষ, ধন্যবাদ!"}</h1>
      <p>{j.mood === 1 ? "আপনার কথা অন্যদের ভালো মিস্ত্রি বেছে নিতে সাহায্য করবে।" : `${name}কে আপনি ${taka(j.paid ?? 0)} দিয়েছেন।`}</p>
      {j.mood === 1
        ? <Link className="btn rani" href={`/find/${j.trade}`}>অন্য কাউকে খুঁজুন</Link>
        : <Link className="btn rani" href={`/hire/${j.trade}?w=${w.id}`}>{name}কে আবার ডাকুন</Link>}
      <Link className="textlink" href="/">হোমে যান</Link>
    </section>
  );
}
