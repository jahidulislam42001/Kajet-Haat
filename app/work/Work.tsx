"use client";
import Link from "next/link";
import { useState } from "react";
import { areaById } from "@/lib/areas";
import { finishWork, giveBackWork, refuseOffer, sawCallOff, switchWork, takeOffer, useAct, useLive, useStore } from "@/lib/store";
import type { Offer } from "@/lib/types";
import { tradeById } from "@/lib/trades";
import { bn, DAY, firstName, taka } from "@/lib/words";
import { Notes } from "@/components/Forms";
import { Icon } from "@/components/Icons";
import { Portrait } from "@/components/Portrait";
import { NoNet } from "@/components/Shell";
import { Thing } from "@/components/Thing";
import { Speak } from "@/components/Voice";

export function Work() {
  const s = useStore();
  const [money, setMoney] = useState(0);
  const [paying, setPaying] = useState(false);
  const { act, busy, trouble } = useAct();
  useLive(s?.worker ? 8000 : 0);
  if (!s) return <section className="page narrow" aria-busy="true" />;
  const w = s.worker;
  if (!w && s.offline) return <NoNet />;
  if (!w) return (
    <section className="page narrow empty"><Portrait look={26} className="big-face" /><h1>কাজ পেতে আগে নাম লিখান</h1><p>দুই মিনিট লাগে, টাকা লাগে না।</p><Link className="btn main" href="/join">নাম লিখান</Link>{!s.phone && <Link className="textlink" href="/login?to=/work">আগে নাম লিখিয়েছেন? এখানে ঢুকুন</Link>}</section>
  );
  const area = areaById(w.area)!.bn;

  if (w.active && paying) return (
    <section className="page narrow center">
      <h1>কত টাকা পেলেন?</h1>
      <Notes value={money} onChange={setMoney} />
      <button type="button" className="btn main" disabled={!money || busy} onClick={() => act(async () => { await finishWork(w.active!.id, money); setPaying(false); setMoney(0); })}>টাকা পেয়েছি</button>
      {trouble && <p className="warn" role="alert">{trouble}</p>}
      <button type="button" className="textlink" onClick={() => setPaying(false)}>কাজ এখনো শেষ হয়নি</button>
    </section>
  );

  return (
    <>
      <section className="purse" data-on={w.on || undefined}>
        <div className="purse-in">
          <Portrait look={w.look} photo={w.photo} className="purse-face" />
          <div className="purse-words"><h1>{firstName(s.name)}, আপনার আয়</h1><p className="sum">{taka(w.earned)}</p><p>{w.jobsDone ? `${bn(w.jobsDone)}টা কাজ শেষ করেছেন` : "প্রথম কাজটা নিলেই এখানে আয় জমবে"}</p></div>
          <button type="button" role="switch" aria-checked={w.on} className="switch" disabled={busy} onClick={() => act(() => switchWork(!w.on))}><i /><span>{w.on ? "আজ কাজ করব" : "আজ ছুটি"}</span></button>
        </div>
      </section>

      <section className="page narrow work-page">
        {trouble && <p className="warn" role="alert">{trouble}</p>}
        {w.calledOff && <div className="really" role="alert"><p>{w.calledOff.stopped ? <>কাজের হাট <b>{w.calledOff.name}</b> নামের ক্রেতার কাজটা বন্ধ করেছে।</> : <><b>{w.calledOff.name}</b> কাজটা বাতিল করেছেন।</>} আর যেতে হবে না।</p><button type="button" className="btn main small" disabled={busy} onClick={() => act(() => sawCallOff(w.calledOff!.id))}>বুঝেছি</button></div>}
        {w.active ? (
          <Active o={w.active} onDone={() => setPaying(true)} onBack={() => act(() => giveBackWork(w.active!.id))} busy={busy} />
        ) : !w.on ? (
          <div className="empty"><h2>আজ আপনার ছুটি</h2><p>কেউ আপনাকে ডাকতে পারবে না। কাজ চাইলে ওপরের বোতামে চাপ দিন।</p></div>
        ) : w.offers.length ? (
          <>
            <h2>{bn(w.offers.length)}টা নতুন কাজ</h2>
            <ul className="offers">{w.offers.map((o) => <OfferCard key={o.id} o={o} busy={busy} onNo={() => act(() => refuseOffer(o.id))} onYes={() => act(async () => { await takeOffer(o.id); window.scrollTo({ top: 0 }); })} />)}</ul>
          </>
        ) : (
          <div className="empty"><h2>এখন নতুন কাজ নেই</h2><p>{area} এলাকায় কেউ ডাকলেই এখানে দেখাবে।</p></div>
        )}
        <Link className="textlink" href="/join">আমার কাজ, এলাকা বা দাম বদলান</Link>
      </section>
    </>
  );
}

/** What the customer wrote, or what else they sent. */
const about = (o: Offer) => {
  if (o.note) return o.note;
  const t = tradeById(o.trade)!;
  if (t.askBn) return o.voice ? "কী করতে হবে মুখে বলেছেন, শুনুন" : t.problemBn;
  return o.voice ? "সমস্যাটা মুখে বলেছেন, শুনুন" : o.photo ? "সমস্যার ছবি দিয়েছেন" : "এসে দেখতে হবে";
};

function Said({ o }: { o: Offer }) {
  if (!o.voice && !o.photo) return null;
  return <div className="said">{o.voice && <audio controls preload="metadata" src={o.voice} aria-label={`${o.name} যা বলেছেন`} />}{o.photo && <img src={o.photo} alt={`${o.name} যে ছবি দিয়েছেন`} />}</div>;
}

function OfferCard({ o, busy, onNo, onYes }: { o: Offer; busy: boolean; onNo: () => void; onYes: () => void }) {
  const t = tradeById(o.trade)!;
  const area = areaById(o.area)!.bn;
  return (
    <li className="offer">
      <div className="offer-top" style={{ background: t.color }}>
        <Thing id={o.trade} size={88} />
        <div>{o.forMe && <p className="crown">শুধু আপনাকে ডেকেছেন</p>}<h3>{about(o)}</h3></div>
        <Speak text={`${o.name} ডেকেছেন। ${about(o)}। ${DAY[o.day]} যেতে হবে, ${area}। আসার খরচ পাবেন ${o.fee} টাকা।`} />
      </div>
      <Said o={o} />
      <p className="offer-facts"><b>{DAY[o.day]}</b><span>{area}</span><span>{o.name}</span><b className="fee">{taka(o.fee)}</b></p>
      <div className="two">
        <button type="button" className="btn plain" disabled={busy} onClick={onNo}>পারব না</button>
        <button type="button" className="btn main" disabled={busy} onClick={onYes}><Icon name="check" />কাজটা নেব</button>
      </div>
    </li>
  );
}

function Active({ o, busy, onDone, onBack }: { o: Offer; busy: boolean; onDone: () => void; onBack: () => void }) {
  const t = tradeById(o.trade)!;
  const place = `${o.address}, ${areaById(o.area)!.bn}`;
  return (
    <>
      <h2>এই কাজে যাচ্ছেন</h2>
      <div className="offer">
        <div className="offer-top" style={{ background: t.color }}><Thing id={o.trade} size={88} /><h3>{about(o)}</h3><Speak text={`${o.name}। ঠিকানা ${place}। ${about(o)}`} /></div>
        <Said o={o} />
        <dl className="facts"><div><dt>কার বাসা</dt><dd>{o.name}</dd></div><div><dt>কোথায়</dt><dd>{place}</dd></div><div><dt>কখন</dt><dd>{DAY[o.day]}</dd></div><div><dt>আসার খরচ</dt><dd>{taka(o.fee)}</dd></div></dl>
        {o.phone && <a className="btn main" href={`tel:${o.phone}`}><Icon name="phone" />{firstName(o.name)}কে ফোন করুন</a>}
        <button type="button" className="btn sun" onClick={onDone}><Icon name="check" />কাজ শেষ, টাকা পেয়েছি</button>
      </div>
      <button type="button" className="textlink" disabled={busy} onClick={onBack}>যেতে পারছি না, কাজ ফেরত দিন</button>
    </>
  );
}
