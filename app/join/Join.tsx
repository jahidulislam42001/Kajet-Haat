"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { tradeById, TRADES, type TradeId } from "@/lib/trades";
import { areaById } from "@/lib/areas";
import { becomeWorker, useAct, useStore, useWorkers } from "@/lib/store";
import { bn, firstName, taka } from "@/lib/words";
import { Ask } from "@/components/Shell";
import { AreaPicker, PhoneCheck, PhotoButton, TalkBox } from "@/components/Forms";
import { Icon } from "@/components/Icons";
import { Portrait } from "@/components/Portrait";
import { Thing } from "@/components/Thing";
import { Speak } from "@/components/Voice";

const LOOKS = [2, 77, 9, 1005, 26, 1002];

export function Join() {
  const router = useRouter();
  const s = useStore();
  const [at, setAt] = useState(1);
  const [trades, setTrades] = useState<TradeId[]>([]);
  const [area, setArea] = useState("");
  const [fee, setFee] = useState(300);
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [look, setLook] = useState(LOOKS[0]);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const { act, busy, trouble } = useAct();
  const { list } = useWorkers(trades[0], area);
  useEffect(() => { window.scrollTo(0, 0); }, [at]);
  useEffect(() => {
    if (!s || signedIn !== null) return;
    setSignedIn(Boolean(s.phone)); setName(s.name);
    if (s.worker) { setTrades(s.worker.trades); setArea(s.worker.area); setFee(s.worker.fee); setPhoto(s.worker.photo); setLook(s.worker.look); }
  }, [s, signedIn]);

  if (!s || signedIn === null) return <div className="ask" aria-busy="true" />;
  const of = signedIn ? 5 : 6;
  const frame = { step: at, of, onBack: () => (at > 1 ? setAt(at - 1) : router.back()) };
  const next = () => setAt(at + 1);
  const toggle = (id: TradeId) => setTrades((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < 3 ? [...l, id] : l));
  const near = (list ?? []).map((w) => w.fee);
  const join = async () => { await becomeWorker({ name: name.trim(), trades, area, fee, photo, look }); router.replace("/work"); };

  if (at === 1) return (
    <Ask {...frame} title="আপনি কী কাজ পারেন?" foot={
      <button type="button" className="btn main" disabled={!trades.length} onClick={() => { if (!s.worker) setFee(tradeById(trades[0])!.fee); next(); }}>
        {trades.length ? `${bn(trades.length)}টা কাজ বেছেছেন, এরপর` : "ছবিতে চাপ দিয়ে বাছুন"}</button>}>
      <p className="soft center">তিনটা পর্যন্ত বাছতে পারবেন।</p>
      <ul className="trades pickable">
        {TRADES.map((t) => (
          <li key={t.id}><button type="button" style={{ background: t.color }} aria-pressed={trades.includes(t.id)} disabled={trades.length === 3 && !trades.includes(t.id)} onClick={() => toggle(t.id)}>
            <Thing id={t.id} /><span>{t.bn}</span>{trades.includes(t.id) && <i><Icon name="check" size={26} /></i>}</button></li>
        ))}
      </ul>
      {!signedIn && <Link className="textlink" href="/login?to=/work">আগে নাম লিখিয়েছেন? এখানে ঢুকুন</Link>}
    </Ask>
  );
  if (at === 2) return (
    <Ask {...frame} title="কোন এলাকায় কাজ করবেন?"><AreaPicker value={area} onPick={(id) => { setArea(id); next(); }} /></Ask>
  );
  if (at === 3) return (
    <Ask {...frame} title="কাজ দেখতে যেতে কত নেবেন?" foot={<button type="button" className="btn main" onClick={next}>এই দাম ঠিক আছে</button>}>
      <div className="stepper">
        <button type="button" onClick={() => setFee((f) => Math.max(50, f - 50))} aria-label="৫০ টাকা কমান">−</button>
        <output>{bn(fee)}<small>টাকা</small></output>
        <button type="button" onClick={() => setFee((f) => Math.min(5000, f + 50))} aria-label="৫০ টাকা বাড়ান">+</button>
      </div>
      {near.length > 0 && <p className="center">{areaById(area)?.bn} এলাকায় অন্যরা {bn(Math.min(...near))} থেকে {taka(Math.max(...near))} নেন।</p>}
      <p className="tip">পুরো টাকা আপনার। কাজের আসল দাম দেখে ঠিক করবেন।</p>
    </Ask>
  );
  if (at === 4) return (
    <Ask {...frame} title="আপনার নাম কী?" foot={<button type="button" className="btn main" disabled={name.trim().length < 2} onClick={next}>এরপর</button>}>
      <TalkBox label="নাম" value={name} onChange={setName} autoComplete="name" />
    </Ask>
  );
  if (at === 5) {
    const go = () => { if (signedIn) void act(join); else next(); };
    return (
      <Ask {...frame} title="ক্রেতারা আপনাকে এভাবে দেখবেন" foot={<button type="button" className="btn main" disabled={busy} onClick={go}>{busy ? "একটু অপেক্ষা করুন…" : "সুন্দর, এরপর"}</button>}>
        {trouble && <p className="warn" role="alert">{trouble}</p>}
        <div className="mycard" style={{ background: tradeById(trades[0])!.color }}>
          <Portrait look={look} photo={photo} />
          <div><b>{name}</b><span>{trades.map((t) => tradeById(t)!.bn).join(", ")}</span><span>{areaById(area)?.bn}, {taka(fee)}</span></div>
        </div>
        <PhotoButton front label={photo ? "অন্য ছবি তুলুন" : "নিজের ছবি তুলুন"} onPhoto={setPhoto} />
        <p className="soft center">ছবি দিলে মানুষ বেশি ভরসা পায়। না চাইলে একটা আঁকা মুখ নিন।</p>
        <div className="looks">{LOOKS.map((l, i) => <button type="button" key={l} aria-label={`আঁকা মুখ ${bn(i + 1)}`} aria-pressed={!photo && look === l} onClick={() => { setLook(l); setPhoto(null); }}><Portrait look={l} /></button>)}</div>
      </Ask>
    );
  }
  return (
    <Ask {...frame} title={`${firstName(name)}, আপনার নম্বর দিন`}>
      <div className="line mid"><p className="soft">আপনি কাজ নিলে ক্রেতা এই নম্বরে ফোন করবেন।</p><Speak text="আপনার মোবাইল নম্বর লিখুন। তারপর চার সংখ্যার একটা গোপন পিন দিন।" /></div>
      <PhoneCheck name={name} onDone={join} />
    </Ask>
  );
}
