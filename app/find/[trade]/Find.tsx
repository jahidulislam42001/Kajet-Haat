"use client";
import Link from "next/link";
import { useRef } from "react";
import type { Trade } from "@/lib/trades";
import { areaById } from "@/lib/areas";
import { findWorkers, type Worker } from "@/lib/people";
import { setArea, useStore } from "@/lib/store";
import { bn, taka } from "@/lib/words";
import { AreaPicker } from "@/components/Forms";
import { Face, Icon } from "@/components/Icons";
import { Portrait } from "@/components/Portrait";
import { Thing } from "@/components/Thing";
import { Speak } from "@/components/Voice";

function Person({ w, color, best }: { w: Worker; color: string; best?: boolean }) {
  return (
    <li className={best ? "person best" : "person"}>
      <div className="person-face" style={{ background: color }}><Portrait look={w.look} /></div>
      <div className="person-words">
        {best && <p className="crown">সবচেয়ে বেশি মানুষ খুশি</p>}
        <h2>{w.name}</h2>
        <p className="happy"><Face mood={3} size={26} /><span><b>{bn(w.happy)} জন</b> খুশি</span></p>
        <p className="fee"><b>{taka(w.fee)}</b> আসার খরচ</p>
      </div>
      <Link className="btn rani" href={`/hire/${w.trade}?w=${w.id}`} aria-label={`${w.name}কে ডাকুন`}>ডাকুন</Link>
    </li>
  );
}

export function Find({ trade }: { trade: Trade }) {
  const s = useStore();
  const box = useRef<HTMLDialogElement>(null);
  const area = areaById(s?.area ?? "mirpur")!;
  const list = findWorkers(trade.id, area.id);
  return (
    <>
      <section className="panel" style={{ background: trade.color }}>
        <div className="panel-in">
          <Link href="/" className="round" aria-label="হোমে ফিরে যান"><Icon name="back" size={28} /></Link>
          <div className="panel-words">
            <h1>{trade.bn}</h1>
            <button type="button" className="where" onClick={() => box.current?.showModal()} aria-label={`এলাকা ${area.bn}, বদলাতে চাপ দিন`}>
              <Icon name="pin" />{area.bn}<Icon name="down" size={20} />
            </button>
          </div>
          <Thing id={trade.id} className="panel-art" />
        </div>
      </section>

      <section className="page people-page">
        <div className="line">
          <p>{area.bn} এলাকায় এখন <b>{bn(list.length)} জন</b> আসতে পারবেন।</p>
          <Speak text={`${area.bn} এলাকায় ${list.length} জন ${trade.bn} আছেন। যাকে পছন্দ, তার ছবির পাশে ডাকুন লেখা বোতামে চাপ দিন।`} />
        </div>
        <ul className="people">{list.map((w, i) => <Person key={w.id} w={w} color={trade.color} best={i === 0} />)}</ul>
        <Link className="anyone" href={`/hire/${trade.id}`}>
          <Icon name="people" size={40} /><span><b>কাকে ডাকবেন বুঝতে পারছেন না?</b>সবাইকে জানান, যে আগে পারবেন তিনি আসবেন।</span>
        </Link>
      </section>

      <dialog ref={box} className="sheet" onClick={(e) => { if (e.target === box.current) box.current?.close(); }} aria-label="এলাকা বেছে নিন">
        <div className="sheet-in">
          <div className="line"><h2>আপনি কোথায় আছেন?</h2><button type="button" className="round" onClick={() => box.current?.close()} aria-label="বন্ধ করুন"><Icon name="close" /></button></div>
          <AreaPicker value={area.id} onPick={(id) => { setArea(id); box.current?.close(); }} />
        </div>
      </dialog>
    </>
  );
}
