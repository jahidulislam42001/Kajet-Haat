import type { TradeId } from "@/lib/trades";
import { m } from "./ArtDefs";

/** The cutting edge of a saw, from one end to the other. */
function teeth(x1: number, y1: number, x2: number, y2: number, n: number, deep: number) {
  const [dx, dy] = [(x2 - x1) / n, (y2 - y1) / n];
  const len = Math.hypot(dx, dy);
  const [nx, ny] = [(-dy / len) * deep, (dx / len) * deep];
  return Array.from({ length: n }, (_, i) =>
    `L${(x1 + dx * (i + 0.5) - nx).toFixed(1)} ${(y1 + dy * (i + 0.5) - ny).toFixed(1)}L${(x1 + dx * (i + 1)).toFixed(1)} ${(y1 + dy * (i + 1)).toFixed(1)}`).join("");
}
const Shade = ({ y = 108, rx = 46 }: { y?: number; rx?: number }) => <ellipse cx="60" cy={y} rx={rx} ry="5" fill="#10231f" opacity=".13" />;
const shine = { stroke: "#fff", strokeLinecap: "round" as const, fill: "none", opacity: 0.75 };

/** A box seen slightly from the right, so it has a front, a side and a top. */
const Box = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => (
  <g>
    <path d={`M${x} ${y}h${w}v${h}h${-w}z`} fill={m("card")} />
    <path d={`M${x + w} ${y}l9-7v${h}l-9 7z`} fill="#8d653c" />
    <path d={`M${x} ${y}l9-7h${w}l-9 7z`} fill="#e2bf96" />
    <path d={`M${x + w / 2 - 4} ${y}h8v${h * 0.36}h-8z`} fill="#efdfc4" opacity=".85" />
    <path d={`M${x + 5} ${y + h - 8}h9M${x + 5} ${y + h - 5}h6`} stroke="#7c5730" strokeWidth="1.3" opacity=".6" />
  </g>
);
const Wheel = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="none" stroke="var(--tyre, #1d2528)" strokeWidth="3.600" />
    <circle cx={x} cy={y} r={r - 2.6} fill="none" stroke="#a5b1b5" strokeWidth="1" />
    {Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 8;
      const [c, s] = [Math.cos(a) * (r - 2), Math.sin(a) * (r - 2)];
      return <path key={i} d={`M${(x - c).toFixed(1)} ${(y - s).toFixed(1)}L${(x + c).toFixed(1)} ${(y + s).toFixed(1)}`} stroke="#8b999e" strokeWidth=".7" />;
    })}
    <circle cx={x} cy={y} r="2.600" fill="#45535a" />
  </g>
);

/** The cycle van, also used on the street under the house. */
export const CycleVan = () => (
  <g>
    <Box x={14} y={34} w={26} h={22} /><Box x={43} y={26} w={24} h={30} />
    <path d="M8 57h70v6H8z" fill={m("wood")} /><path d="M8 63h70v2.500H8z" fill="#5f3f24" />
    <path d="M26 65v18M74 64h14l12-22M88 64l12 22M96 50l4 36M74 64l14 22h12" stroke="var(--frame, #2b383c)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M94 42h13" stroke="var(--frame, #1b2529)" strokeWidth="4" strokeLinecap="round" /><path d="M78 51h13c0 4-3 5-6 5s-7-1-7-5z" fill="#1b2529" />
    <Wheel x={26} y={86} r={17} /><Wheel x={100} y={87} r={16} />
  </g>
);

/** A cycle rickshaw with its folding painted hood. */
export const Rickshaw = () => (
  <g>
    <path d="M42 63l30 4 21-25M72 67l-7-27M93 42l9 32M66 45h26" stroke="var(--frame, #2b383c)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M89 37h13" stroke="var(--frame, #1b2529)" strokeWidth="4" strokeLinecap="round" /><path d="M58 35h15c0 4-3 6-7 6s-8-2-8-6z" fill="#1b2529" />
    <path d="M7 47C2 20 20 3 45 4c8 0 14 2 18 6L52 24c-13-5-23 5-24 23z" fill={m("red")} /><path d="M12 47c-2-20 11-35 33-36M19 47c0-15 9-26 27-28" stroke="#6b1d12" strokeWidth="1.400" fill="none" opacity=".75" />
    <path d="M63 10L52 24c-13-5-23 5-24 23" stroke="#f0b44c" strokeWidth="2.600" fill="none" strokeDasharray="3 1.600" />
    <path d="M23 41h30a4 4 0 0 1 4 4v5H23z" fill="#1f6a5a" /><path d="M7 47h49v7c0 7-6 11-13 11H17c-7 0-10-7-10-13z" fill="#174f5c" /><path d="M7 47h49v3H7z" fill="#f0b44c" />
    <path d="M31 62c-4-3-4-6 0-10 4 4 4 7 0 10zM31 62c-5 0-8-3-9-7 5 0 8 3 9 7zM31 62c5 0 8-3 9-7-5 0-8 3-9 7z" fill="#f7e9ea" /><path d="M12 57c3-3 5-3 7 0M43 57c3-3 5-3 7 0" stroke="#e5785f" strokeWidth="1.600" fill="none" />
    <path d="M52 61h17v3.500H52z" fill="#8d653c" />
    <Wheel x={28} y={74} r={16} /><Wheel x={103} y={74} r={16} />
  </g>
);

const ART: Record<TradeId, React.ReactNode> = {
  plumber: (
    <>
      <path d="M10 36h9a3 3 0 0 1 3 3v30a3 3 0 0 1-3 3h-9z" fill={m("chrome")} />
      <path d="M22 44h34c18 0 32 9 32 29v9H70v-6c0-7-5-11-13-11H22z" fill={m("chrome")} />
      <path d="M48 31h11v15H48z" fill={m("chrome")} /><path d="M34 21h39a5 5 0 0 1 0 10H34a5 5 0 0 1 0-10z" fill={m("chrome")} />
      <path d="M67 80h24v6H67z" fill="#65747a" />
      <path d="M26 48.500h32c10 0 18 3 22 10" {...shine} strokeWidth="2.400" />
      <path d="M79 91c5 7 8 11 8 15.500a8 8 0 0 1-16 0c0-4.500 3-8.500 8-15.500z" fill={m("water")} /><path d="M75.500 106a4 4 0 0 0 2.500 4" {...shine} strokeWidth="1.600" />
    </>
  ),
  electrician: (
    <>
      <circle cx="60" cy="48" r="52" fill={m("glow")} />
      <path d="M60 13c-18 0-31 13-31 30 0 12 7 19 12 26 3 4 4 8 4 12h30c0-4 1-8 4-12 5-7 12-14 12-26 0-17-13-30-31-30z" fill={m("glass")} />
      <path d="M52 81l-3-30 7 8 4-7 4 7 7-8-3 30" stroke="#a9691a" strokeWidth="1.600" fill="none" strokeLinejoin="round" />
      <path d="M38 41c1-9 7-15 15-18" {...shine} strokeWidth="3.600" />
      <path d="M45 82h30v5a3 3 0 0 1-3 3H48a3 3 0 0 1-3-3z" fill={m("chrome")} /><path d="M47 91h26v4a3 3 0 0 1-3 3H50a3 3 0 0 1-3-3z" fill={m("chrome")} />
      <path d="M50 99h20l-4 7H54z" fill="#26323a" />
    </>
  ),
  painter: (
    <>
      <path d="M14 46h50v44c-5 5-8-2-13 2s-8 7-12 2-8 2-12-1-8 1-13-3z" fill="#7fae9c" /><path d="M14 46h50v10H14z" fill="#5c8f7d" opacity=".5" />
      <path d="M12 20h68a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V24a4 4 0 0 1 4-4z" fill={m("green")} /><path d="M13 26h62" {...shine} strokeWidth="2.400" opacity=".4" />
      <path d="M84 34h20v26H82v10" stroke="#8b999e" strokeWidth="4" fill="none" strokeLinejoin="round" />
      <path d="M77 68h10v8H77z" fill={m("chrome")} /><path d="M76 75h12l2 30a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4z" fill={m("dark")} />
    </>
  ),
  carpenter: (
    <>
      <Shade y={110} rx={52} />
      <path d="M6 88h108v18H6z" fill={m("woodpale")} /><path d="M6 103h108v3H6z" fill="#8a6238" />
      <path d="M14 94c18-3 30 3 48 0s28 2 44-1M12 99c22 2 40-2 60 0" stroke="#94683a" strokeWidth="1" fill="none" opacity=".7" />
      <path d={`M14 32L82 42L80 74${teeth(80, 74, 14, 44, 17, -3.4)}z`} fill={m("steel")} /><path d="M20 36l58 9" {...shine} strokeWidth="2" />
      <path d="M79 38c5-9 15-12 23-7s9 14 6 23-9 22-19 24c-8 1-12-5-11-13z" fill={m("wood")} />
      <path d="M89 47c3-5 8-6 11-3s3 7 1 12-6 10-10 9-5-12-2-18z" fill="#f3f6f4" /><circle cx="83.500" cy="48" r="1.800" fill="#d9c08a" /><circle cx="83" cy="65" r="1.800" fill="#d9c08a" />
    </>
  ),
  mason: (
    <>
      <Shade y={110} rx={52} />
      <path d="M8 74h104v34H8z" fill="#cfc6b8" />
      {[[8, 74, 32], [43, 74, 32], [78, 74, 34], [8, 92, 14], [25, 92, 32], [60, 92, 32], [95, 92, 17]].map(([x, y, w]) => <path key={`${x}${y}`} d={`M${x} ${y}h${w}v15h${-w}z`} fill={m("brick")} />)}
      <path d="M10 66c16-7 44-7 72 0v8H10z" fill="#a9a9a2" /><path d="M10 66c16-7 44-7 72 0" stroke="#cbcbc4" strokeWidth="2" fill="none" />
      <path d="M14 58l46-32 14 30c-20 5-40 5-60 2z" fill={m("steel")} /><path d="M24 53l33-23" {...shine} strokeWidth="2.200" />
      <path d="M65 38c4-8 8-11 16-13" stroke="#77858a" strokeWidth="4" fill="none" /><path d="M79 20l25-8a5 5 0 0 1 4 10l-25 9z" fill={m("wood")} />
    </>
  ),
  ac: (
    <>
      <path d="M12 26h96a6 6 0 0 1 6 6v30a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V32a6 6 0 0 1 6-6z" fill="#10231f" opacity=".12" transform="translate(0 4)" />
      <path d="M12 22h96a6 6 0 0 1 6 6v30a8 8 0 0 1-8 8H14a8 8 0 0 1-8-8V28a6 6 0 0 1 6-6z" fill={m("white")} />
      <path d="M6 50h108" stroke="#c0cbc9" strokeWidth="1.200" /><path d="M16 56h88v4.500H16z" fill="#33413f" /><path d="M16 60.500h88l-3 3.500H19z" fill="#b8c5c3" />
      <path d="M14 27h50" stroke="#fff" strokeWidth="3" strokeLinecap="round" /><circle cx="103" cy="42" r="2.200" fill="#2a9d77" /><path d="M88 42h9" stroke="#a5b1b5" strokeWidth="2" />
      <path d="M32 74c-7 9 7 15 0 28M60 74c-7 10 7 18 0 34M88 74c-7 9 7 15 0 28" stroke={m("chill")} strokeWidth="5" fill="none" strokeLinecap="round" />
    </>
  ),
  cleaner: (
    <>
      <Shade />
      <path d="M95.500 8l4 1.200L82 62l-5-1.500z" fill={m("wood")} />
      <path d="M69 58l20 6-3 9-20-6z" fill={m("dark")} /><path d="M66 66l21 7c4 12 4 22 1 34l-40-9c8-9 14-19 18-32z" fill={m("straw")} />
      <path d="M69 71l-14 27M75 73l-9 28M80 75l-3 29M85 76l1 30" stroke="#8b6223" strokeWidth="1.200" />
      <path d="M8 60h46l-5 42a6 6 0 0 1-6 5H19a6 6 0 0 1-6-5z" fill={m("water")} /><ellipse cx="31" cy="60" rx="23" ry="6" fill="#2f7898" /><ellipse cx="31" cy="60.500" rx="19" ry="4.200" fill="#d7ecf2" />
      <path d="M8 60c2-26 44-26 46 0" stroke="#77858a" strokeWidth="2.400" fill="none" /><path d="M15 70l3 27" {...shine} strokeWidth="2.600" opacity=".45" />
    </>
  ),
  van: <><Shade y={106} rx={54} /><CycleVan /></>,
  loader: <><Shade y={108} rx={52} /><Box x={8} y={64} w={42} h={42} /><Box x={56} y={58} w={48} h={48} /><Box x={26} y={26} w={42} h={32} /></>,
  appliance: (
    <>
      <Shade y={112} rx={40} />
      <path d="M32 8h56a5 5 0 0 1 5 5v96H27V13a5 5 0 0 1 5-5z" fill={m("fridge")} /><path d="M27 44h66" stroke="#6f7e83" strokeWidth="1.600" /><path d="M27 45.500h66" stroke="#fff" strokeWidth="1" />
      <path d="M35 20h3.500v17H35zM35 52h3.500v28H35z" fill="#5d6c71" /><path d="M66 18h16v9H66z" fill="#223034" /><path d="M69 22.500h10" stroke="#8fd3e6" strokeWidth="1.600" />
      <path d="M32 109h8v4h-8zM80 109h8v4h-8z" fill="#26323a" />
    </>
  ),
  welder: (
    <>
      <path d="M26 12h44c12 0 17 9 17 20v28c0 22-15 38-39 38S9 82 9 60V32c0-11 5-20 17-20z" fill={m("dark")} />
      <path d="M22 30h52a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V34a4 4 0 0 1 4-4z" fill="#0e1618" /><path d="M24 34h48v20H24z" fill="#0f5a49" /><path d="M24 34h22L32 54h-8z" fill="#5fb39b" opacity=".55" />
      <path d="M36 72h24M39 78h18M42 84h12" stroke="#0e1618" strokeWidth="2.400" strokeLinecap="round" /><path d="M17 26c2-6 6-9 12-9h16" {...shine} strokeWidth="2" opacity=".35" />
      <circle cx="94" cy="88" r="25" fill={m("glow")} /><circle cx="94" cy="88" r="5" fill="#fffbe9" />
      <path d="M94 70v9M94 97v10M76 88h9M103 88h9M82 76l6 6M100 94l7 7M106 76l-6 6M88 94l-6 7" stroke="#f0a63a" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  mechanic: (
    <>
      <Shade y={110} rx={42} />
      <circle cx="50" cy="66" r="43" fill={m("tyre")} /><circle cx="50" cy="66" r="27" fill={m("steel")} /><circle cx="50" cy="66" r="23" fill="#5b6a6f" />
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M46 62l1-19h6l1 19z" fill={m("steel")} transform={`rotate(${a} 50 66)`} />)}
      <circle cx="50" cy="66" r="7" fill={m("chrome")} />
      <path d="M62 86l31-46c-5-9-2-20 9-25l-3 14 8 6 11-7c2 13-7 22-18 21L70 92a5.500 5.500 0 0 1-8-6z" fill={m("chrome")} />
    </>
  ),
  barber: (
    <>
      <Shade y={112} rx={48} />
      <path d="M97 10h7a5 5 0 0 1 5 5v88a5 5 0 0 1-5 5h-7z" fill={m("dark")} />
      <path d={Array.from({ length: 19 }, (_, i) => `M83 ${12 + i * 5}h14v2.600H83a1.300 1.300 0 0 1 0-2.600z`).join("")} fill="#26323a" />
      <path d="M104.500 16v80" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" fill="none" opacity=".35" />
      <g transform="translate(43 58) rotate(17)"><path d="M-4.500 6C-6.500-14-5-34 1.500-54 5.500-36 6-14 4.500 6z" fill={m("chrome")} /><path d="M-4.500 4h9L2 27l-8 3z" fill={m("steel")} /><ellipse cx="-6" cy="40" rx="10" ry="12.500" fill="none" stroke={m("red")} strokeWidth="6.500" /></g>
      <g transform="translate(43 58) rotate(-17)"><path d="M4.500 6C6.500-14 5-34-1.500-54-5.500-36-6-14-4.500 6z" fill={m("chrome")} /><path d="M1.500-46C-1-30-1.500-16-1.500-4" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" fill="none" opacity=".75" /><path d="M4.500 4h-9L-2 27l8 3z" fill={m("steel")} /><ellipse cx="6" cy="40" rx="10" ry="12.500" fill="none" stroke={m("red")} strokeWidth="6.500" /></g>
      <circle cx="43" cy="58" r="4.600" fill="#45535a" /><path d="M40.500 56l5 4" stroke="#c6d0d2" strokeWidth="1.400" strokeLinecap="round" />
    </>
  ),
  cobbler: (
    <>
      <Shade y={110} rx={52} />
      <path d="M12 95h94c5 0 7 3 6 6s-4 4-8 4H46l-4-2v5H13a2 2 0 0 1-2-2z" fill={m("dark")} />
      <path d="M15 45c9 5 24 5 34-1l24 20c9 6 34 5 37 23 1 4 0 8-3 8H13c-3-15 5-32 2-50z" fill={m("wood")} />
      <path d="M15 45c9 5 24 5 34-1l4 3.500c-11 7-27 8-37.500 3.500z" fill="#5f3f24" />
      <path d="M82 68c-5 8-6 17-4 27h29c3 0 4-4 3-8-2-13-17-16-28-19z" fill="#6f4727" opacity=".6" />
      <path d="M14 72c9-2 15 3 17 23H13c-1-8 0-15 1-23z" fill="#6f4727" opacity=".6" />
      <path d="M50 56l10-6M57 62l10-6M64 68l10-5" stroke="#f6ead6" strokeWidth="3" strokeLinecap="round" />
      <path d="M88 76c7 1 13 4 15 8" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" fill="none" opacity=".6" />
      <path d="M17 91h88" stroke="#f0b44c" strokeWidth="2" strokeDasharray="4.500 3.200" fill="none" />
      <path d="M89 44l6 45 1.500 0 1.500-46z" fill={m("steel")} />
      <path d="M88 40h11v6H88z" fill={m("chrome")} /><path d="M85 14c0-7 17-8 17 0 0 9-3 13-3 26H88c0-13-3-17-3-26z" fill={m("red")} /><path d="M90 14c0 7 2 11 2 19" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" fill="none" opacity=".5" />
    </>
  ),
  locksmith: (
    <>
      <Shade y={110} rx={50} />
      <path d="M27 56V34a18.500 18.500 0 0 1 37 0v22" stroke="#65747a" strokeWidth="10" fill="none" /><path d="M27 56V34a18.500 18.500 0 0 1 37 0v22" stroke="#c6d0d2" strokeWidth="7" fill="none" />
      <path d="M25 54V34c0-9 5-16 13-19" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".75" />
      <path d="M18 50h55a7 7 0 0 1 7 7v44a7 7 0 0 1-7 7H18a7 7 0 0 1-7-7V57a7 7 0 0 1 7-7z" fill={m("amber")} />
      <path d="M11 94h69v7a7 7 0 0 1-7 7H18a7 7 0 0 1-7-7z" fill="#8a5a1c" opacity=".35" /><path d="M11 63h69" stroke="#a9691a" strokeWidth="1.400" opacity=".6" />
      <path d="M17 57v32" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" fill="none" opacity=".6" />
      <path d="M45.500 69a7 7 0 0 1 4 12.700L52 95H39l2.500-13.300a7 7 0 0 1 4-12.700z" fill="#26323a" />
      <path d="M92.500 48h7v56l-3.500 4-3.500-4z" fill={m("steel")} /><path d="M93 82h-9v6h4v5h-4v7h9z" fill="#a5b1b5" /><path d="M97.500 50v50" stroke="#77858a" strokeWidth="1.200" />
      <circle cx="96" cy="33" r="13" fill="none" stroke={m("chrome")} strokeWidth="8" /><path d="M85 28a12 12 0 0 1 8-7" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" fill="none" opacity=".8" />
      <path d="M90 47h12v5H90z" fill={m("chrome")} />
    </>
  ),
};

/** One drawing per trade, all lit from the same side. */
export function Thing({ id, size, className }: { id: TradeId; size?: number; className?: string }) {
  return <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden="true">{ART[id]}</svg>;
}
