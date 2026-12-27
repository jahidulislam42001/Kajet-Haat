"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { tradeById, type TradeId } from "@/lib/trades";
import { m } from "./ArtDefs";
import { CycleVan } from "./Thing";

/** Where each broken thing is, as a share of the drawing (640 x 860). */
const SPOTS: { id: TradeId; x: number; y: number; w: number; h: number }[] = [
  { id: "mason", x: 34, y: 14, w: 262, h: 124 },
  { id: "ac", x: 34, y: 158, w: 278, h: 188 },
  { id: "painter", x: 328, y: 158, w: 278, h: 188 },
  { id: "plumber", x: 34, y: 362, w: 278, h: 188 },
  { id: "electrician", x: 328, y: 362, w: 278, h: 188 },
  { id: "cleaner", x: 34, y: 566, w: 278, h: 188 },
  { id: "carpenter", x: 328, y: 566, w: 278, h: 188 },
  { id: "van", x: 130, y: 770, w: 476, h: 84 },
];

type RoomLook = { wall: string; left: string; right: string; floor: string; ceil: string };

/** A room with a back wall, side walls, floor and ceiling, lit by a lamp. Inside it, 278 x 188. */
function Room({ x, y, look, lamp = 139, name, children }: { x: number; y: number; look: RoomLook; lamp?: number; name: TradeId; children: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`} className={`room room-${name}`} clipPath="url(#m-room)">
      <path d="M0 0h278v188H0z" fill={look.wall} />
      <path d="M0 0l26 14v130L0 188z" fill={look.left} /><path d="M278 0l-26 14v130l26 44z" fill={look.right} />
      <path d="M0 0h278l-26 14H26z" fill={look.ceil} /><path d="M0 188h278l-26-44H26z" fill={look.floor} />
      <path d="M26 141h226v3H26z" fill="#fff" opacity=".35" />
      <ellipse cx={lamp} cy="44" rx="150" ry="118" fill={m("glow")} opacity=".62" />
      {children}
      <path d="M0 0h278v5H0zM0 0h4v188H0z" fill="#10231f" opacity=".16" />
    </g>
  );
}
const Window = ({ x, y, w = 58, h = 62 }: { x: number; y: number; w?: number; h?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M-3-3h${w + 6}v${h + 6}H-3z`} fill="#eef1ee" /><path d={`M0 0h${w}v${h}H0z`} fill={m("dusk")} />
    <path d={`M${w / 2 - 1} 0h2v${h}h-2zM0 ${h * 0.42}h${w}v2H0z`} fill="#eef1ee" /><path d={`M-6 ${h + 3}h${w + 12}v3H-6z`} fill="#c9cfca" />
  </g>
);
const Pendant = ({ x, drop = 26, on = true }: { x: number; drop?: number; on?: boolean }) => (
  <g transform={`translate(${x} 6)`}>
    <path d={`M0 0v${drop}`} stroke="#26323a" strokeWidth="1.400" />
    {on && <ellipse cx="0" cy={drop + 16} rx="44" ry="34" fill={m("glow")} />}
    <path d={`M-5 ${drop}h10l10 13h-30z`} fill="#26323a" /><path d={`M-8 ${drop + 13}h16c0 6-3 8-8 8s-8-2-8-8z`} fill={on ? "#fff3cf" : "#8b9290"} />
  </g>
);
const plant = (x: number, y: number, k = 1) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0-14c-16-4-20-18-18-26 10 3 17 12 18 26zM0-14c14-6 20-18 17-30-11 5-18 16-17 30zM0-14c-4-14-2-28 3-36 6 11 5 25-3 36z" fill="#3f7a5f" /><path d="M0-14c14-6 20-18 17-30-7 9-12 18-17 30z" fill="#28584a" />
    <path d="M-10-14h20l-3 14H-7z" fill="#a5654d" /><path d="M2-14h8L7 0H1z" fill="#80452f" />
  </g>
);

const LOOK = {
  bed: { wall: "#c3d0ce", left: "#a9b9b7", right: "#b1c0be", floor: "#7e6048", ceil: "#dfe6e3" },
  living: { wall: "#c9b195", left: "#ad9579", right: "#b69e82", floor: "#6e5442", ceil: "#e6dccd" },
  bath: { wall: "#c5d5d3", left: "#a7bbb8", right: "#afc2bf", floor: "#8fa5a2", ceil: "#e2ebe9" },
  study: { wall: "#cdbf9f", left: "#b0a283", right: "#b9ab8c", floor: "#77593f", ceil: "#e8dfca" },
  kitchen: { wall: "#d8d2c0", left: "#bab4a2", right: "#c3bdab", floor: "#93897a", ceil: "#ebe7da" },
  dining: { wall: "#afbdae", left: "#93a393", right: "#9bab9b", floor: "#775840", ceil: "#dae1d7" },
};

/**
 * The home page's menu is a house at dusk, cut open. A small light marks what is broken.
 * Tapping it repairs it, then opens the people who do that work.
 */
export function House() {
  const router = useRouter();
  const [fixed, setFixed] = useState<TradeId | null>(null);

  const go = (id: TradeId) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (fixed) return;
    setFixed(id);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => router.push(`/find/${id}`), calm ? 0 : 520);
  };

  return (
    <div className="house" data-fixed={fixed ?? undefined}>
      <svg viewBox="0 0 640 860" aria-hidden="true">
        <clipPath id="m-room"><path d="M0 0h278v188H0z" /></clipPath>
        {/* roof: solar panel, water tank, plants */}
        <path d="M322 138l12-46h74l12 46z" fill="#1c3346" /><path d="M329 115h84M347 92l-7 46M371 92v46M395 92l7 46" stroke="#6f8ea3" strokeWidth="1.300" />
        <path d="M452 126h96v14h-96z" fill="#7f7a70" /><path d="M456 74c0-20 88-20 88 0v52h-88z" fill={m("tank")} /><path d="M456 88h88M456 102h88M456 115h88" stroke="#0a1011" strokeWidth="1.600" /><path d="M488 56h24v5h-24z" fill="#10181a" />
        <path d="M560 140v-34h14v34" stroke="#8a857a" strokeWidth="3" fill="none" />{plant(592, 140, 0.8)}{plant(432, 140, 0.6)}

        {/* stair room on the roof: the mason's job */}
        <g className="room-mason">
          <path d="M34 26h256v114H34z" fill={m("plaster")} /><path d="M34 26h22v114H34z" fill="#10231f" opacity=".1" /><path d="M24 16h276v12H24z" fill={m("slab")} /><path d="M34 28h256v4H34z" fill="#10231f" opacity=".2" />
          <path d="M60 50h40v90H60z" fill="#40372d" /><path d="M64 54h32v86H64z" fill={m("wood")} /><path d="M69 60h22v28H69zM69 95h22v34H69z" fill="#5f3f24" opacity=".45" /><circle cx="91" cy="96" r="2" fill="#e2bd72" />
          <g className="broken">
            <path d="M150 38l26-4 20 5 28-3 18 8-4 13 8 9-15 7-4 12-22-2-12 7-16-8-18 4-8-13-12-6 7-12z" fill="#6d3427" />
            {[[156, 40, 24], [183, 40, 25], [211, 41, 24], [148, 51, 15], [166, 51, 25], [194, 51, 25], [222, 52, 14], [156, 62, 22], [181, 62, 25], [209, 62, 25], [166, 73, 21], [190, 73, 22]].map(([x, y, w]) => <path key={`${x}${y}`} d={`M${x} ${y}h${w}v9h${-w}z`} fill={m("brick")} />)}
            <path d="M152 40l-22 6 5 12-18 8 4 16-10 14M240 58l18 6-3 14 14 9-4 16M196 84l6 14-9 10 5 20" stroke="#40372d" strokeWidth="2" fill="none" strokeLinejoin="round" />
            <path d="M176 140l5-8 11 1 3 7zM204 140l4-6 9 1 3 5z" fill="#a3543f" />
          </g>
        </g>
        <path d="M14 138h612v20H14z" fill={m("slab")} /><path d="M14 155h612v4H14z" fill="#10231f" opacity=".28" />

        {/* bedroom: the AC drips */}
        <Room x={34} y={158} look={LOOK.bed} lamp={70} name="ac">
          <Window x={176} y={30} /><path d="M166 24h14c-1 26-3 50-9 74h-7z" fill="#58796f" /><path d="M244 24h-14c1 26 3 50 9 74h7z" fill="#58796f" /><path d="M160 22h90v3h-90z" fill="#40372d" />
          <g className="broken"><path d="M78 62h7v58h-7zM104 62h10v44h-10zM124 62h5v66h-5z" fill={m("streak")} /></g>
          <path d="M40 34h104v32H40z" fill="#10231f" opacity=".14" /><path d="M42 30h100a4 4 0 0 1 4 4v22a7 7 0 0 1-7 7H45a7 7 0 0 1-7-7V34a4 4 0 0 1 4-4z" fill={m("white")} /><path d="M46 53h92v4H46z" fill="#33413f" /><circle className="lamp" cx="136" cy="44" r="2" fill="#d3493a" />
          <path d="M126 128h122v20H126z" fill={m("white")} /><path d="M246 98h8v64h-8z" fill={m("wood")} /><path d="M122 146h126v11H122z" fill={m("wood")} /><path d="M126 157h6v10h-6zM240 157h6v10h-6z" fill="#5f3f24" />
          <path d="M122 124c24-5 52-5 78 0v24h-78z" fill={m("green")} /><path d="M190 123l10 1v24h-10z" fill="#0b4f41" /><path d="M208 118h32a6 6 0 0 1 0 12h-32a6 6 0 0 1 0-12z" fill="#fff" />
          <path d="M40 140h40v4H40zM44 144h4v26h-4zM72 144h4v26h-4z" fill={m("wood")} /><path d="M56 118h10l6 14H50z" fill="#ffe7b4" /><path d="M59.500 132h3v8h-3z" fill="#5f3f24" />
          <g className="broken"><path className="drip" d="M92 66c3 5 5 7 5 9.500a5 5 0 0 1-10 0c0-2.500 2-4.500 5-9.500z" fill={m("water")} /><path className="drip late" d="M118 66c3 5 5 7 5 9.500a5 5 0 0 1-10 0c0-2.500 2-4.500 5-9.500z" fill={m("water")} /><ellipse cx="100" cy="172" rx="26" ry="5" fill="#b9d6de" opacity=".7" /></g>
          <g className="mended"><path d="M62 66c-5 9 5 14 0 26M92 66c-5 10 5 16 0 32M122 66c-5 9 5 14 0 26" stroke={m("chill")} strokeWidth="4" fill="none" strokeLinecap="round" /></g>
        </Room>

        {/* living room: the paint is peeling */}
        <Room x={328} y={158} look={LOOK.living} lamp={196} name="painter">
          <g className="broken">
            <ellipse cx="100" cy="54" rx="92" ry="52" fill={m("damp")} />
            <path d="M36 24l20-2 11 6 17-6 19 4 12-5 21 5 5 13-9 9 7 11-13 8 4 11-17 1-7 10-15-7-11 6-12-9-15 4-3-13-12-5 6-13-9-9z" fill="#a49c8f" />
            <path d="M52 36l22-3 14 6 22-5 14 9-6 14-20 4-10 8-18-8-16-2z" fill="#918a7e" opacity=".55" />
            <path d="M36 24l20-2 11 6 17-6 19 4 12-5 21 5 5 13-9 9" stroke="#f0e4d0" strokeWidth="2.200" fill="none" strokeLinejoin="round" />
            <path d="M158 30l11 3 3 11-9 6-9-7zM168 62l8 2 1 9-8 2-5-6z" fill="#a49c8f" /><path d="M158 30l11 3 3 11" stroke="#f0e4d0" strokeWidth="1.600" fill="none" />
            <path d="M139 57l-13 8 4 11 11 9 5-15z" fill="#e2cfb1" /><path d="M141 85l5-15-7-13-1 15z" fill="#92785a" /><path d="M58 83l15-4 3 13-9 8-9-6z" fill="#e2cfb1" /><path d="M67 100l9-8-3-13-2 12z" fill="#92785a" />
            <path d="M180 170l9-5 7 4-5 5zM206 177l7-4 6 3-4 4zM28 172l8-4 6 4-5 4z" fill="#e2cfb1" />
          </g>
          <path d="M192 74h22l8 26h-38z" fill="#ffe7b4" /><path d="M202 100h2.500v62H202z" fill="#40372d" /><path d="M192 161h22v3h-22z" fill="#40372d" />
          <path d="M44 106a8 8 0 0 1 8-8h108a8 8 0 0 1 8 8v36H44z" fill={m("dark")} /><path d="M50 124h54v14H50zM107 124h54v14h-54z" fill="#4d6068" /><path d="M36 118a7 7 0 0 1 14 0v34H36zM162 118a7 7 0 0 1 14 0v34h-14z" fill="#35454b" /><path d="M42 138h128v16H42z" fill="#2a383d" /><path d="M46 154h6v7h-6zM160 154h6v7h-6z" fill="#5f3f24" />
          <path d="M60 108l20-3 4 19-20 3z" fill="#c99242" />
          {plant(238, 168, 0.95)}
        </Room>

        {/* bathroom: the tap leaks */}
        <Room x={34} y={362} look={LOOK.bath} name="plumber">
          <path d="M26 32h226M26 50h226M26 68h226M26 86h226M26 104h226M26 122h226M44 14v130M62 14v130M80 14v130M98 14v130M116 14v130M134 14v130M152 14v130M170 14v130M188 14v130M206 14v130M224 14v130" stroke="#fff" strokeWidth=".8" opacity=".6" />
          <path d="M82 22h70v54H82z" fill="#10231f" opacity=".12" /><path d="M80 20h70v52H80z" fill="#f4f7f6" /><path d="M83 23h64v46H83z" fill={m("mirror")} /><path d="M96 69l24-46h12l-24 46z" fill="#fff" opacity=".35" />
          <path d="M184 44h54v2.500h-54z" fill="#77858a" /><path d="M192 45h34v46h-34z" fill="#4b8271" /><path d="M192 80h34v4h-34z" fill="#dfe9e4" /><path d="M216 45h10v46h-10z" fill="#28544a" opacity=".5" />
          <path d="M104 122h20v40h-20z" fill={m("white")} /><path d="M98 160h32v5H98z" fill="#d5dedc" />
          <path d="M72 98h86c0 20-16 30-32 30h-22c-16 0-32-10-32-30z" fill={m("white")} /><path d="M68 93h94a3 3 0 0 1 0 7H68a3 3 0 0 1 0-7z" fill="#fff" /><path d="M68 98h94v2H68z" fill="#b9c6c3" />
          <path d="M104 93V80h28v7" stroke="#6f7e83" strokeWidth="7" fill="none" strokeLinejoin="round" /><path d="M104 93V80h28v7" stroke="#d6dfe0" strokeWidth="3.500" fill="none" strokeLinejoin="round" /><path d="M96 73h16v4H96z" fill="#77858a" />
          <g className="broken">
            <path className="drip" d="M132 88c3.500 6 5.500 8 5.500 11a5.500 5.500 0 0 1-11 0c0-3 2-5 5.500-11z" fill={m("water")} />
            <path d="M150 99c5 1 7 5 7 12 0 20-2 34 4 54h-9c-4-20-2-36-3-52z" fill={m("water")} opacity=".85" />
            <ellipse cx="152" cy="170" rx="74" ry="11" fill={m("water")} opacity=".85" /><path d="M96 168c22-6 60-7 92-2" stroke="#e6f3f7" strokeWidth="1.800" fill="none" opacity=".9" />
          </g>
          <path d="M34 128h26v20H34zM38 118h8v10h-8zM49 114h7v14h-7z" fill="#8a6b4e" />
        </Room>

        {/* study: the light is out */}
        <Room x={328} y={362} look={LOOK.study} name="electrician">
          <path d="M40 40h72v4H40z" fill={m("wood")} /><path d="M46 22h6v18h-6zM53 19h7v21h-7zM61 24h5v16h-5zM67 21h8v19h-8zM92 28h14v12H92z" fill="#7b4d3b" /><path d="M53 19h7v21h-7zM67 21h8v19h-8z" fill="#3f6b62" />
          <path d="M176 46h30v24h-30z" fill="#eef1ee" /><path d="M181 51h8v14h-8zM193 51h8v14h-8z" fill="#c7cfcb" /><path d="M191 70c0 20 8 14 8 40" stroke="#26323a" strokeWidth="1.600" fill="none" />
          <path d="M60 110h132v6H60z" fill={m("wood")} /><path d="M66 116h5v48h-5zM181 116h5v48h-5z" fill="#5f3f24" /><path d="M140 116h41v18h-41z" fill="#9a6b42" /><path d="M158 124h6v2h-6z" fill="#e2bd72" />
          <path d="M78 104h34l3 6H75z" fill="#eef1ee" /><path d="M94 104l1 6" stroke="#a5b1b5" /><path d="M150 96h12v14h-12z" fill="#3f6b62" /><path d="M153 86l1 10M158 84l-1 12" stroke="#e2bd72" strokeWidth="1.600" />
          <path d="M104 126h36v5h-36zM106 131h4v36h-4zM134 131h4v36h-4zM104 92h4v34h-4zM136 92h4v34h-4zM108 96h28v5h-28zM108 106h28v5h-28z" fill={m("wood")} />
          <path className="dark" d="M0 0h278v188H0z" fill="#061b22" />
          <g className="unlit"><Pendant x={139} drop={34} on={false} /></g><g className="lit"><Pendant x={139} drop={34} /></g>
          <circle className="spark" cx="191" cy="71" r="13" fill={m("glow")} /><path className="spark" d="M191 65v5M191 73v5M185 71h4M194 71h4" stroke="#ffd584" strokeWidth="1.500" strokeLinecap="round" />
        </Room>

        {/* kitchen: it needs cleaning */}
        <Room x={34} y={566} look={LOOK.kitchen} lamp={96} name="cleaner">
          <path d="M112 70h140v28H112z" fill="#e9e6da" /><path d="M112 84h140M130 70v28M148 70v28M166 70v28M184 70v28M202 70v28M220 70v28M238 70v28" stroke="#c9c3b2" strokeWidth=".9" />
          <path d="M146 22h106v38H146z" fill="#365d54" /><path d="M199 22v38" stroke="#23433c" strokeWidth="1.600" /><path d="M192 44h3v9h-3zM203 44h3v9h-3z" fill="#e2bd72" />
          <path d="M116 104h136v50H116z" fill="#365d54" /><path d="M161 106v46M206 106v46" stroke="#23433c" strokeWidth="1.600" /><path d="M134 112h10v2.500h-10zM178 112h10v2.500h-10zM224 112h10v2.500h-10z" fill="#e2bd72" /><path d="M112 98h140v7H112z" fill={m("slab")} />
          <path d="M202 93h44v5h-44z" fill="#26323a" /><path d="M208 78h30v15h-30z" fill={m("steel")} /><path d="M206 76h34v3h-34zM220 72h6v4h-6z" fill="#5d6c71" />
          <Pendant x={78} drop={20} />
          <g className="broken">
            <path d="M126 95h26v3h-26zM129 91h22v3h-22zM125 87h25v3h-25zM130 83h20v3h-20z" fill="#f4f6f5" /><path d="M126 94.500h26M129 90.500h22M125 86.500h25" stroke="#96876b" strokeWidth="1" /><path d="M160 88l10-3 3 12h-12z" fill="#a5b1b5" />
            <path d="M126 105c3 10-2 18 2 27 2-9 5-17 1-27zM150 105c2 6 0 12 2 18 3-6 2-12 1-18z" fill="#8a7040" opacity=".75" />
            <path d="M44 74c10-4 18 5 13 12s-22 2-13-12zM70 96c6-3 11 3 8 8s-13 1-8-8zM56 104c4-2 7 2 5 5s-8 0-5-5z" fill="#7a6a48" opacity=".45" />
            <ellipse cx="120" cy="172" rx="68" ry="8" fill="#5d4f35" opacity=".45" />
            <path d="M42 170c-7-18-2-36 12-42l-4-9 7 3 5-4 3 5 7-2-4 8c13 7 18 24 11 41z" fill={m("dark")} /><path d="M56 131c-5 9-7 19-6 30" stroke="#7e8f95" strokeWidth="1.600" fill="none" opacity=".7" />
            <path d="M94 170l3-10 9-3 8 5 1 8zM150 174l5-7 8 1 3 6z" fill="#eae6da" /><path d="M97 160l6 5 11-3M103 165l-1 5" stroke="#b9b19c" strokeWidth="1" fill="none" /><path d="M124 176l3-12 9 2-2 11z" fill="#a85443" /><path d="M176 176c4-6 12-7 17-3-5 0-9 2-11 5z" fill="#d9a93f" />
          </g>
        </Room>

        {/* dining room: the chair is broken */}
        <Room x={328} y={566} look={LOOK.dining} lamp={186} name="carpenter">
          <path d="M44 30h66v44H44z" fill="#5f3f24" /><path d="M48 34h58v36H48z" fill="#e9ede8" /><path d="M54 40h46v24H54z" fill="#9fb7ae" /><path d="M54 64l14-14 10 8 8-10 14 16z" fill="#456f62" />
          <path d="M136 108h106v7H136z" fill={m("wood")} /><path d="M144 115h6l-2 50h-4zM228 115h6v50h-4z" fill="#5f3f24" />
          <path d="M172 100h34c0 6-6 8-17 8s-17-2-17-8z" fill="#f4f6f5" /><circle cx="182" cy="97" r="5" fill="#c98a2c" /><circle cx="191" cy="95" r="6" fill="#a9493a" /><circle cx="199" cy="98" r="4.500" fill="#6f8f4a" /><path d="M216 96h9l-1 12h-7z" fill="#dff0f3" opacity=".85" />
          <Pendant x={189} drop={30} />
          <g className="broken">
            <g transform="rotate(-17 86 164)"><path d="M46 78h5v84h-5zM84 78h5v52h-5z" fill={m("wood")} /><path d="M51 84h33v6H51zM51 97h33v6H51zM51 110h33v5H51z" fill="#a8764a" /><path d="M44 126h56v7H44z" fill={m("woodpale")} /><path d="M92 133h5v13l-2-3-1 5-2-4z" fill="#875a34" /></g>
            <g transform="rotate(8 116 170)"><path d="M102 168h34v5h-34l-4-1 3-2-4-1z" fill={m("wood")} /></g>
          </g>
          <g className="mended"><path d="M46 80h5v86h-5zM84 80h5v86h-5zM94 132h5v34h-5z" fill={m("wood")} /><path d="M51 86h33v6H51zM51 99h33v6H51zM51 112h33v5H51z" fill="#a8764a" /><path d="M44 127h57v7H44z" fill={m("woodpale")} /></g>
        </Room>

        {/* concrete frame */}
        <path d="M20 158h14v600H20zM606 158h14v600h-14zM312 158h16v600h-16z" fill="#c4bdb0" /><path d="M31 158h3v600h-3zM325 158h3v600h-3zM617 158h3v600h-3z" fill="#10231f" opacity=".18" />
        <path d="M20 346h600v16H20zM20 550h600v16H20zM20 754h600v10H20z" fill={m("slab")} /><path d="M20 360h600v3H20zM20 564h600v3H20z" fill="#10231f" opacity=".25" />

        {/* street */}
        <path d="M0 762h640v14H0z" fill="#6e7672" /><path d="M0 774h640v3H0z" fill="#3f4745" /><path d="M0 777h640v83H0z" fill="#1f2a2d" />
        <path d="M24 846h52M116 846h52M208 846h52M300 846h52M576 846h52" stroke="#d6dfe0" strokeWidth="3" opacity=".45" />
        <g className="van-art"><ellipse cx="478" cy="842" rx="78" ry="6" fill="#000" opacity=".35" /><g transform="translate(404 744) scale(1.140 .940)"><CycleVan /></g></g>
      </svg>

      {SPOTS.map((s) => {
        const t = tradeById(s.id)!;
        return (
          <Link key={s.id} href={`/find/${s.id}`} className={`spot at-${s.id}`} onClick={go(s.id)}
            style={{ left: `${s.x / 6.4}%`, top: `${s.y / 8.6}%`, width: `${s.w / 6.4}%`, height: `${s.h / 8.6}%` }}>
            <span>{t.problemBn}</span>
          </Link>
        );
      })}
    </div>
  );
}

/** The city behind the house: plain shapes with a few lit windows. */
export function Skyline() {
  const heights = [92, 128, 74, 150, 110, 178, 96, 138, 84, 160, 120, 190, 104, 146, 80, 170, 116, 134, 90, 156, 108, 182, 98, 126];
  return (
    <svg className="skyline" viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {heights.map((h, i) => (
        <g key={i} transform={`translate(${i * 60} ${220 - h})`}>
          <path d={`M0 0h${i % 3 ? 58 : 48}v${h}H0z`} fill={i % 2 ? "#123a43" : "#0f323b"} />
          {i % 4 === 1 && <path d="M12-10h16v10H12z" fill="#0f323b" />}{i % 5 === 2 && <path d="M36-20v20" stroke="#0f323b" strokeWidth="2" />}
          {Array.from({ length: Math.floor(h / 26) }, (_, r) => ((i * 7 + r * 5) % 4 === 0 ? <path key={r} d={`M${8 + ((i + r) % 3) * 14} ${14 + r * 24}h7v10h-7z`} fill="#e8b563" opacity=".55" /> : null))}
        </g>
      ))}
    </svg>
  );
}
