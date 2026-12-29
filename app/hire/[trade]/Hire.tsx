"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Trade } from "@/lib/trades";
import { areaById } from "@/lib/areas";
import { makeJob, useAct, useStore, useWorkers } from "@/lib/store";
import type { Day, Worker } from "@/lib/types";
import { bn, DAY, firstName, taka } from "@/lib/words";
import { Ask } from "@/components/Shell";
import { AreaPicker, PhoneCheck, PhotoButton, TalkBox } from "@/components/Forms";
import { Icon } from "@/components/Icons";
import { Portrait } from "@/components/Portrait";
import { Thing } from "@/components/Thing";
import { Recorder, Speak } from "@/components/Voice";

type Step = "day" | "tell" | "where" | "who" | "sure";

export function Hire({ trade, worker }: { trade: Trade; worker: Worker | null }) {
  const router = useRouter();
  const s = useStore();
  const [at, setAt] = useState(0);
  const [day, setDay] = useState<Day>("now");
  const [voice, setVoice] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [area, setAreaHere] = useState(worker?.area ?? "");
  const [address, setAddress] = useState("");
  const [name, setName] = useState("");
  const [picking, setPicking] = useState(false);
  // People who have signed in before skip that question. Decided once, so the steps do not shift underneath them.
  const [steps, setSteps] = useState<Step[]>([]);
  const { act, busy, trouble } = useAct();
  const { list } = useWorkers(worker ? undefined : trade.id, area);

  useEffect(() => {
    if (!s || steps.length) return;
    setSteps(s.phone && s.name ? ["day", "tell", "where", "sure"] : ["day", "tell", "where", "who", "sure"]);
    setAreaHere((a) => a || s.area); setAddress(s.address); setName(s.name);
  }, [s, steps.length]);
  useEffect(() => { window.scrollTo(0, 0); }, [at]);

  if (!s || !steps.length) return <div className="ask" aria-busy="true" />;
  const step = steps[at];
  const next = () => setAt((n) => n + 1);
  const back = () => (at ? setAt(at - 1) : router.back());
  const who = worker ? firstName(worker.name) : trade.bn;
  const frame = { step: at + 1, of: steps.length, onBack: back };

  if (step === "day") return (
    <Ask {...frame} title="কখন আসবে?" art={worker ? <Portrait look={worker.look} photo={worker.photo} className="ask-face" /> : <Thing id={trade.id} size={84} />}>
      <div className="choices three">
        {(["now", "today", "tomorrow"] as Day[]).map((d) => (
          <button type="button" key={d} className={`choice day-${d}`} onClick={() => { setDay(d); next(); }}><span><Icon name={d} size={34} /></span>{DAY[d]}</button>
        ))}
      </div>
    </Ask>
  );

  if (step === "tell") return (
    <Ask {...frame} title={trade.askBn ?? "সমস্যাটা কী?"} foot={<button type="button" className="btn main" onClick={next}>{voice || photo || note.trim() || trade.askBn ? "এরপর" : "এসে দেখলেই হবে"}</button>}>
      <Recorder value={voice} onChange={setVoice} />
      {photo
        ? <div className="shot"><img src={photo} alt="আপনার তোলা ছবি" /><button type="button" className="round" onClick={() => setPhoto(null)} aria-label="ছবি বাদ দিন"><Icon name="close" /></button></div>
        : <PhotoButton label="ছবি তুলে দেখান" onPhoto={setPhoto} />}
      <label className="field"><span>চাইলে লিখুন</span><textarea rows={2} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder={`যেমন: ${trade.egBn ?? "রান্নাঘরের কল থেকে পানি পড়ে"}`} /></label>
    </Ask>
  );

  if (step === "where") return (
    <Ask {...frame} title="কোন বাসায় আসবে?" foot={!picking && <button type="button" className="btn main" disabled={address.trim().length < 3} onClick={next}>এরপর</button>}>
      {picking
        ? <AreaPicker value={area} onPick={(id) => { setAreaHere(id); setPicking(false); }} />
        : <>
            <div className="field"><span>এলাকা</span>
              {worker
                ? <p className="fixed-area"><Icon name="pin" />{areaById(area)?.bn}</p>
                : <button type="button" className="where wide" onClick={() => setPicking(true)}><Icon name="pin" />{areaById(area)?.bn}<Icon name="down" size={20} /></button>}
            </div>
            <TalkBox label="বাসা, রাস্তা, কত তলা" value={address} onChange={setAddress} hint="বাসা ১২, রোড ৫, ৩ তলা" autoComplete="street-address" />
          </>}
    </Ask>
  );

  if (step === "who") return (
    <Ask {...frame} title="আপনার নাম আর নম্বর দিন">
      <TalkBox label="আপনার নাম" value={name} onChange={setName} autoComplete="name" />
      {name.trim().length > 1
        ? <PhoneCheck name={name} onDone={next} />
        : <p className="soft">নাম দিলে নম্বর দেওয়ার ঘর আসবে।</p>}
      <p className="soft">মিস্ত্রি হ্যাঁ বলার আগে কেউ আপনার নম্বর দেখবে না।</p>
    </Ask>
  );

  const fees = (list ?? []).map((w) => w.fee);
  const [low, high] = [Math.min(...fees), Math.max(...fees)];
  const price = worker ? taka(worker.fee) : !fees.length ? "মিস্ত্রি বলবেন" : low === high ? taka(low) : `${bn(low)} থেকে ${taka(high)}`;
  const send = () => act(async () => router.replace(`/job/${await makeJob({ trade: trade.id, area, address: address.trim(), day, note: note.trim(), voice, photo, askedId: worker?.id ?? null })}`));
  const aloud = `${who}, ${DAY[day]} আসবেন। ঠিকানা ${areaById(area)?.bn}, ${address}। আসার খরচ ${price}। ঠিক থাকলে নিচের বোতামে চাপ দিন।`;
  return (
    <Ask {...frame} title="সব ঠিক আছে?" foot={<button type="button" className="btn main" disabled={busy} onClick={send}>{busy ? "খবর পাঠাচ্ছি…" : `হ্যাঁ, ${worker ? `${who}কে ` : ""}ডাকুন`}</button>}>
      {trouble && <p className="warn" role="alert">{trouble}</p>}
      <div className="ticket" style={{ "--c": trade.color } as React.CSSProperties}>
        <div className="ticket-top">
          {worker ? <Portrait look={worker.look} photo={worker.photo} /> : <Thing id={trade.id} />}
          <div><b>{worker?.name ?? "যে আগে পারবেন"}{worker?.sample && <span className="tag">নমুনা</span>}</b><span>{trade.bn}</span></div>
          <Speak text={aloud} />
        </div>
        <dl>
          <div><dt>কখন</dt><dd>{DAY[day]}</dd></div>
          <div><dt>কোথায়</dt><dd>{address}, {areaById(area)?.bn}</dd></div>
          {(voice || photo || note.trim()) && <div><dt>{trade.askBn ? "কাজ" : "সমস্যা"}</dt><dd>{note.trim() || [voice && "আপনার বলা কথা", photo && "ছবি"].filter(Boolean).join(" আর ")}</dd></div>}
          <div className="sum"><dt>আসার খরচ</dt><dd>{price}</dd></div>
        </dl>
        <p>কাজের দাম মিস্ত্রি দেখে বলবেন। আপনি রাজি হলে তবেই কাজ শুরু।</p>
      </div>
    </Ask>
  );
}
