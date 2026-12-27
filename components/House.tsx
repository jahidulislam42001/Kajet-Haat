"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { tradeById, type TradeId } from "@/lib/trades";

const INK = "#221A57";

/** Where each broken thing is, as a share of the drawing (640 x 860). */
const SPOTS: { id: TradeId; x: number; y: number; w: number; h: number }[] = [
  { id: "mason", x: 34, y: 26, w: 268, h: 112 },
  { id: "ac", x: 34, y: 158, w: 278, h: 188 },
  { id: "painter", x: 328, y: 158, w: 278, h: 188 },
  { id: "plumber", x: 34, y: 362, w: 278, h: 188 },
  { id: "electrician", x: 328, y: 362, w: 278, h: 188 },
  { id: "cleaner", x: 34, y: 566, w: 278, h: 188 },
  { id: "carpenter", x: 328, y: 566, w: 278, h: 188 },
  { id: "van", x: 104, y: 780, w: 522, h: 76 },
];

/**
 * The home page's menu is a house. Only broken things move. Tapping one repairs it,
 * then opens the people who do that work.
 */
export function House() {
  const router = useRouter();
  const [fixed, setFixed] = useState<TradeId | null>(null);
  const [near, setNear] = useState<TradeId | null>(null);

  const go = (id: TradeId) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (fixed) return;
    setFixed(id);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => router.push(`/find/${id}`), calm ? 0 : 520);
  };

  return (
    <div className="house" data-fixed={fixed ?? undefined} data-near={near ?? undefined}>
      <svg viewBox="0 0 640 860" aria-hidden="true" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        {/* roof */}
        <path d="M440 66h104v62H440z" fill="#33306B" />
        <path d="M440 66c0-14 104-14 104 0M440 88h104M440 108h104" />
        <path d="M430 140v-12h124v12" fill="#9AA6C8" />
        <path d="M322 140V62M412 140V62" strokeWidth="6" />
        <path d="M322 68c30 14 60 14 90 0" strokeWidth="3" />
        <path d="M334 73l24 5v42l-24-4z" fill="#DB1A6B" /><path d="M366 79l28-4v36l-28 4z" fill="#2E9FE6" />
        <path d="M341 90l10 2M341 102l10 2" stroke="#FFCB2E" />

        {/* parapet wall: the mason's job */}
        <g className="spot-mason">
          <path d="M34 72h256v68H34z" fill="#F0826B" />
          <path d="M34 95h256M34 117h256M80 72v23M136 72v23M192 72v23M248 72v23M58 95v22M112 95v22M166 95v22M222 95v22M80 117v23M136 117v23M192 117v23M248 117v23" stroke="#FFD0C2" strokeWidth="4" />
          <path d="M34 72h256v68H34z" />
          <g className="broken">
            <path d="M136 70h58l-8 20 6 12-20 14-14-12 2-14-18-8z" fill="#FFCB2E" />
            <path d="M172 116l-6 10 8 14M158 104l-14 8" />
            <g className="falls"><path d="M150 40h34v16h-34z" fill="#E4573D" transform="rotate(-14 167 48)" /></g>
          </g>
          <path className="mended" d="M136 72h56v23h-56zM112 95h54v22h-54z" fill="#FFB9A8" />
        </g>

        {/* walls */}
        <path d="M18 140h604v18H18z" fill="#DB1A6B" />
        <path d="M22 158h596v600H22z" fill="#fff" />

        {/* bedroom: AC */}
        <g className="spot-ac">
          <path d="M34 158h278v188H34z" fill="#BDE9FB" />
          <path d="M34 312h278v34H34z" fill="#7FD0F5" />
          <path d="M214 176h80v56h-80z" fill="#fff" /><path d="M254 176v56M214 204h80" />
          <path d="M214 232h80" strokeWidth="7" />
          <path d="M128 280h170v42H128z" fill="#6A4BD8" /><path d="M128 262v72M298 280v54" strokeWidth="6" />
          <path d="M136 264h42v18h-42z" fill="#fff" />
          <path d="M190 280c10 10 20 0 30 10s20 0 30 10 20 0 48 6" stroke="#FFCB2E" />
          <path d="M50 182h112v36a6 6 0 0 1-6 6H56a6 6 0 0 1-6-6z" fill="#fff" />
          <path d="M62 212h88" /><circle className="lamp" cx="146" cy="194" r="4" fill="#E4143C" />
          <g className="broken">
            <path className="drip" d="M80 230c4 6 6 8 6 11a6 6 0 0 1-12 0c0-3 2-5 6-11z" fill="#2E9FE6" />
            <path className="drip late" d="M118 230c4 6 6 8 6 11a6 6 0 0 1-12 0c0-3 2-5 6-11z" fill="#2E9FE6" />
            <path d="M66 322c0-8 60-8 60 0s-60 8-60 0z" fill="#2E9FE6" strokeWidth="3" />
          </g>
          <g className="mended" stroke="#2E9FE6" strokeWidth="6"><path d="M72 236c-6 10 6 14 0 26M104 236c-6 12 6 16 0 30M136 236c-6 10 6 14 0 26" /></g>
        </g>

        {/* living room: paint */}
        <g className="spot-painter">
          <path d="M328 158h278v188H328z" fill="#FFB3CB" />
          <path d="M328 312h278v34H328z" fill="#FF8FB1" />
          <g className="broken">
            <path d="M344 174c30-6 60 4 92-2s50 6 56 22-14 26-6 42-30 30-56 22-34 12-60 2-30-20-26-40-8-32 0-46z" fill="#fff" />
            <path d="M364 196c14-4 22 4 34 0M420 226c10-6 18 2 28-4M378 236c8-2 14 2 20-2" strokeWidth="3" />
            <path className="peel" d="M470 172c14 2 24 10 26 24-12 2-24-6-26-24z" fill="#FF8FB1" />
          </g>
          <path className="mended" d="M328 158h278v154H328z" fill="#FF8FB1" stroke="none" />
          <path d="M520 312l22-136M590 312l-22-136M538 204h36M533 236h46M528 268h56" strokeWidth="6" />
          <path d="M452 288h44l-6 36h-32z" fill="#DB1A6B" /><path d="M452 288c4-16 40-16 44 0" />
          <path d="M328 158h278v188H328z" />
        </g>

        {/* bathroom: tap */}
        <g className="spot-plumber">
          <path d="M34 362h278v188H34z" fill="#A9E6F6" />
          <path d="M34 408h278M34 454h278M90 362v148M146 362v148M202 362v148M258 362v148" stroke="#fff" strokeWidth="3" />
          <path d="M34 510h278v40H34z" fill="#4CC3E6" />
          <path d="M208 378h76v64h-76z" fill="#fff" /><path d="M222 394l16-10M222 412l34-22" stroke="#7FD0F5" strokeWidth="5" />
          <path d="M58 452h132c0 28-20 40-44 42h-44c-24-2-44-14-44-42z" fill="#fff" />
          <path d="M108 494h32v30h-32z" fill="#E9EEFA" />
          <path d="M112 450v-34c0-12 32-12 32 0v6" strokeWidth="13" /><path d="M112 450v-34c0-12 32-12 32 0v6" stroke="#B9C0D6" strokeWidth="6" />
          <path d="M100 420h24" strokeWidth="7" />
          <g className="broken">
            <path className="drip" d="M144 430c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z" fill="#2E9FE6" />
            <path d="M186 456c14 8 10 40 22 66" stroke="#2E9FE6" strokeWidth="9" />
            <path d="M152 528c0-12 128-12 128 0s-128 12-128 0z" fill="#2E9FE6" strokeWidth="3" />
          </g>
          <path className="mended" d="M150 468l8 8 16-18" stroke="#0B7F46" strokeWidth="8" />
        </g>

        {/* dark room: light */}
        <g className="spot-electrician">
          <path className="dark" d="M328 362h278v188H328z" fill="#4B3FA0" />
          <path className="dark2" d="M328 516h278v34H328z" fill="#382E85" />
          <path className="beam" d="M467 420l-90 96h180z" fill="#FFE68A" stroke="none" />
          <path d="M467 362v34" />
          <path className="bulb" d="M467 394c-13 0-22 9-22 21 0 9 5 13 9 18h26c4-5 9-9 9-18 0-12-9-21-22-21z" fill="#FFD84A" />
          <path d="M457 433h20v8h-20z" fill="#9AA6C8" />
          <path d="M352 470h74v46h-74z" fill="#6A4BD8" /><path d="M352 492h74" /><path d="M362 470v-20h26v20z" fill="#DB1A6B" />
          <path d="M556 442h34v40h-34z" fill="#fff" /><path d="M566 456v8M580 456v8" />
          <g className="broken spark" stroke="#FFCB2E" strokeWidth="5"><path d="M546 430l-10-10M573 432v-14M600 432l6-8" /></g>
          <path d="M328 362h278v188H328z" />
        </g>

        {/* kitchen: dirt */}
        <g className="spot-cleaner">
          <path d="M34 566h278v188H34z" fill="#C3F0D8" />
          <path d="M34 716h278v38H34z" fill="#5ED29C" />
          <path d="M168 648h130v74H168z" fill="#FFCB2E" /><path d="M160 640h146v12H160z" fill="#fff" /><path d="M233 652v70M222 682v10M244 682v10" />
          <path d="M184 640v-18h36v18zM176 622h52" fill="#9AA6C8" /><path d="M256 640c-10-22 36-22 26 0z" fill="#DB1A6B" />
          <path d="M176 584h112v10H176z" fill="#D98A3D" /><path d="M190 584v-14h14v14M222 584v-10h20v10M258 584v-16h12v16" fill="#fff" />
          <g className="broken">
            <path d="M58 620c8-6 20 0 16 10s-22 8-16-10zM104 592c6-4 14 2 10 8s-16 2-10-8zM122 652c10-6 18 2 14 10s-20 4-14-10z" fill="#8FB59F" strokeWidth="3" />
            <path d="M52 734c4-30 22-26 30-36 10 4 30-2 34 14 14 2 12 14 14 22z" fill="#A97B4F" />
            <path d="M70 722l12-8M94 712l10 10" strokeWidth="3" />
            <g className="flies"><path d="M74 676l4-4 4 4M104 662l4-4 4 4M60 656l4-4 4 4" strokeWidth="3" /></g>
          </g>
          <g className="mended" fill="#fff"><path d="M84 640l7 18 18 7-18 7-7 18-7-18-18-7 18-7zM124 696l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" /></g>
        </g>

        {/* dining room: chair */}
        <g className="spot-carpenter">
          <path d="M328 566h278v188H328z" fill="#FFD9A6" />
          <path d="M328 716h278v38H328z" fill="#F7A145" />
          <path d="M352 584h76v52h-76z" fill="#fff" /><path d="M360 628l18-22 14 14 10-10 18 18z" fill="#5ED29C" strokeWidth="3" />
          <path d="M456 648h138v12H456z" fill="#D98A3D" /><path d="M470 660v66M580 660v66" strokeWidth="8" />
          <path d="M500 648c-8-20 44-20 36 0z" fill="#DB1A6B" /><path d="M552 648v-20h20v20z" fill="#2E9FE6" />
          <g className="broken wobble">
            <path d="M352 650l10 52M392 642l10 52" strokeWidth="8" /><path d="M354 660l40-8M357 674l40-8" strokeWidth="6" />
            <path d="M360 704l62-14 6 10-62 14z" fill="#D98A3D" /><path d="M372 714l4 20M422 700l6 24" strokeWidth="8" />
          </g>
          <path className="broken" d="M394 738l40-6" strokeWidth="8" />
          <g className="mended"><path d="M360 640v90M410 684v46" strokeWidth="8" /><path d="M360 650h0M360 684h52" strokeWidth="10" /><path d="M360 648l34 0v34" strokeWidth="6" /></g>
          <path d="M328 566h278v188H328z" />
        </g>

        {/* floors between the rooms */}
        <path d="M22 346h596v16H22zM22 550h596v16H22z" fill="#FFCB2E" />
        <path d="M22 158h596v600H22zM312 158h16v600h-16z" />
        <path d="M312 160h16v184h-16zM312 364h16v184h-16zM312 568h16v188h-16z" fill="#fff" stroke="none" />

        {/* street */}
        <path d="M0 758h640v102H0z" fill="#4A4E8A" stroke="none" /><path d="M0 758h640" />
        <path d="M20 838h60M120 838h60M220 838h60" stroke="#FFCB2E" strokeWidth="6" />
        <path d="M44 800v-30M44 770c-20 4-30-16-14-26-2-16 28-18 30-4 18 4 10 32-16 30z" fill="#0F9A6A" /><path d="M30 800h28l-4 22H34z" fill="#E4573D" />
        <g className="spot-van"><g className="broken rolls">
          <path d="M430 762h52v34h-52zM386 772h44v24h-44z" fill="#D98A3D" /><path d="M442 772h26M396 782h20" strokeWidth="3" />
          <path d="M360 796h136v12H360z" fill="#DB1A6B" /><path d="M496 802h22l20-34h18M518 802l24 20" /><path d="M506 780h22" strokeWidth="7" />
          <g><circle cx="398" cy="826" r="22" fill="#fff" /><path d="M398 804v44M376 826h44" strokeWidth="3" /></g>
          <g><circle cx="546" cy="828" r="20" fill="#fff" /><path d="M546 808v40M526 828h40" strokeWidth="3" /></g>
        </g></g>
      </svg>

      {SPOTS.map((s) => {
        const t = tradeById(s.id)!;
        return (
          <Link key={s.id} href={`/find/${s.id}`} className={`spot at-${s.id}`} onClick={go(s.id)}
            onPointerEnter={() => setNear(s.id)} onPointerLeave={() => setNear(null)}
            onFocus={() => setNear(s.id)} onBlur={() => setNear(null)}
            style={{ left: `${s.x / 6.4}%`, top: `${s.y / 8.6}%`, width: `${s.w / 6.4}%`, height: `${s.h / 8.6}%` }}>
            <span>{t.problemBn}</span>
          </Link>
        );
      })}
    </div>
  );
}
