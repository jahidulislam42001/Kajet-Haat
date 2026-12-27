"use client";
import Link from "next/link";
import { useState } from "react";
import { areaById } from "@/lib/areas";
import { finishWork, giveBackWork, refuseOffer, switchWork, takeOffer, useStore, type Offer } from "@/lib/store";
import { tradeById } from "@/lib/trades";
import { bn, DAY, firstName, taka } from "@/lib/words";
import { Notes } from "@/components/Forms";
import { Icon } from "@/components/Icons";
import { Portrait } from "@/components/Portrait";
import { Thing } from "@/components/Thing";
import { Speak } from "@/components/Voice";

export function Work() {
  const s = useStore();
  const [money, setMoney] = useState(0);
  const [paying, setPaying] = useState(false);
  const [calling, setCalling] = useState(false);
  if (!s) return <section className="page narrow" aria-busy="true" />;
  const w = s.worker;
  if (!w) return (
    <section className="page narrow empty"><Portrait look={26} className="big-face" /><h1>কাজ পেতে আগে নাম লিখান</h1><p>দুই মিনিট লাগে, টাকা লাগে না।</p><Link className="btn main" href="/join">নাম লিখান</Link></section>
  );
  const area = areaById(w.area)!.bn;

  if (w.active && paying) return (
    <section className="page narrow center">
      <h1>কত টাকা পেলেন?</h1>
      <Notes value={money} onChange={setMoney} />
      <button type="button" className="btn main" disabled={!money} onClick={() => { finishWork(money); setPaying(false); setMoney(0); setCalling(false); }}>টাকা পেয়েছি</button>
      <button type="button" className="textlink" onClick={() => setPaying(false)}>কাজ এখনো শেষ হয়নি</button>
    </section>
  );

  return (
    <>
      <section className="purse" data-on={w.on || undefined}>
        <div className="purse-in">
          <Portrait look={w.look} photo={w.photo} className="purse-face" />
          <div className="purse-words"><h1>{firstName(s.name)}, আপনার আয়</h1><p className="sum">{taka(w.earned)}</p><p>{w.jobsDone ? `${bn(w.jobsDone)}টা কাজ শেষ করেছেন` : "প্রথম কাজটা নিলেই এখানে আয় জমবে"}</p></div>
          <button type="button" role="switch" aria-checked={w.on} className="switch" onClick={() => switchWork(!w.on)}><i /><span>{w.on ? "আজ কাজ করব" : "আজ ছুটি"}</span></button>
        </div>
      </section>

      <section className="page narrow work-page">
        {w.active ? (
          <Active o={w.active} area={area} calling={calling} onCall={() => setCalling(true)} onDone={() => setPaying(true)} />
        ) : !w.on ? (
          <div className="empty"><h2>আজ আপনার ছুটি</h2><p>কেউ আপনাকে ডাকতে পারবে না। কাজ চাইলে ওপরের বোতামে চাপ দিন।</p></div>
        ) : w.offers.length ? (
          <>
            <h2>{bn(w.offers.length)}টা নতুন কাজ</h2>
            <ul className="offers">{w.offers.map((o) => <OfferCard key={o.id} o={o} area={area} fee={w.fee} />)}</ul>
          </>
        ) : (
          <div className="empty"><h2>এখন নতুন কাজ নেই</h2><p>{area} এলাকায় কেউ ডাকলেই এখানে দেখাবে।</p></div>
        )}
        <Link className="textlink" href="/join">আমার কাজ, এলাকা বা দাম বদলান</Link>
      </section>
    </>
  );
}

function OfferCard({ o, area, fee }: { o: Offer; area: string; fee: number }) {
  const t = tradeById(o.trade)!;
  return (
    <li className="offer">
      <div className="offer-top" style={{ background: t.color }}>
        <Thing id={o.trade} size={88} />
        <div>{o.forMe && <p className="crown">শুধু আপনাকে ডেকেছেন</p>}<h3>{o.text}</h3></div>
        <Speak text={`${o.name} ডেকেছেন। ${o.text} ${DAY[o.day]} যেতে হবে, ${area}। আসার খরচ পাবেন ${fee} টাকা।`} />
      </div>
      <p className="offer-facts"><b>{DAY[o.day]}</b><span>{area}</span><span>{o.name}</span><b className="fee">{taka(fee)}</b></p>
      <div className="two">
        <button type="button" className="btn plain" onClick={() => refuseOffer(o.id)}>পারব না</button>
        <button type="button" className="btn main" onClick={() => { takeOffer(o.id); window.scrollTo({ top: 0 }); }}><Icon name="check" />কাজটা নেব</button>
      </div>
    </li>
  );
}

function Active({ o, area, calling, onCall, onDone }: { o: Offer; area: string; calling: boolean; onCall: () => void; onDone: () => void }) {
  const t = tradeById(o.trade)!;
  return (
    <>
      <h2>এই কাজে যাচ্ছেন</h2>
      <div className="offer">
        <div className="offer-top" style={{ background: t.color }}><Thing id={o.trade} size={88} /><h3>{o.text}</h3><Speak text={`${o.name}। ঠিকানা ${o.address}, ${area}। ${o.text}`} /></div>
        <dl className="facts"><div><dt>কার বাসা</dt><dd>{o.name}</dd></div><div><dt>কোথায়</dt><dd>{o.address}, {area}</dd></div><div><dt>কখন</dt><dd>{DAY[o.day]}</dd></div></dl>
        <button type="button" className="btn main" onClick={onCall}><Icon name="phone" />{firstName(o.name)}কে ফোন করুন</button>
        {calling && <p className="tip" role="status">{firstName(o.name)} একজন নমুনা ক্রেতা, তাই ফোন যাবে না। আসল ক্রেতা হলে এখনই কল চলে যেত।</p>}
        <button type="button" className="btn sun" onClick={onDone}><Icon name="check" />কাজ শেষ, টাকা পেয়েছি</button>
      </div>
      <button type="button" className="textlink" onClick={giveBackWork}>যেতে পারছি না, কাজ ফেরত দিন</button>
    </>
  );
}
