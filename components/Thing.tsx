import type { TradeId } from "@/lib/trades";

const INK = "#221A57";

/** One drawing per trade, all on a 120 x 120 board with the same thick ink line. */
const ART: Record<TradeId, React.ReactNode> = {
  plumber: (
    <>
      <path d="M52 20h28M66 20v14" />
      <circle cx="66" cy="19" r="6" fill="#DB1A6B" />
      <path d="M14 38h16v34H14z" fill="#9AA6C8" />
      <path d="M30 42h20c2-6 8-9 16-9s15 4 17 10c10 2 17 10 17 21v8H80v-6c0-3-2-5-5-5H30z" fill="#E9EEFA" />
      <path d="M38 48h14" stroke="#fff" strokeWidth="5" />
      <path d="M76 72h28v9H76z" fill="#9AA6C8" />
      <path d="M90 90c6 8 9 12 9 16a9 9 0 0 1-18 0c0-4 3-8 9-16z" fill="#2E9FE6" />
    </>
  ),
  electrician: (
    <>
      <path d="M60 12c-19 0-33 14-33 32 0 13 7 20 13 27 3 4 4 8 4 12h32c0-4 1-8 4-12 6-7 13-14 13-27 0-18-14-32-33-32z" fill="#FFD84A" />
      <path d="M48 50l8 9 8-9 8 9M56 59v23M66 59v23" />
      <path d="M40 34c2-6 6-9 11-10" stroke="#fff" strokeWidth="5" />
      <path d="M44 83h32v10H44zM48 93h24v9H48z" fill="#9AA6C8" />
      <path d="M54 102h12v6H54z" fill={INK} />
    </>
  ),
  painter: (
    <>
      <path d="M18 74h52v32H18z" fill="#DB1A6B" stroke="none" />
      <path d="M18 74v32M30 106v6M48 106v4" stroke="#DB1A6B" strokeWidth="8" />
      <path d="M16 20h72v30H16z" fill="#FF6FA3" />
      <path d="M24 28h40" stroke="#fff" strokeWidth="5" />
      <path d="M88 35h14v28H76v10" />
      <path d="M69 73h14v36a7 7 0 0 1-14 0z" fill="#FFCB2E" />
    </>
  ),
  carpenter: (
    <>
      <path d="M8 84h104v22H8z" fill="#D98A3D" />
      <path d="M18 95h20M50 92h14M78 97h22" strokeWidth="3" />
      <path d="M20 26l64 22-6 32-9-4-5 5-8-7-6 5-7-8-6 4-6-9-6 3z" fill="#E9EEFA" />
      <path d="M32 38l36 13" stroke="#fff" strokeWidth="5" />
      <path d="M82 42c4-8 12-12 20-8s11 14 7 22-13 15-22 13-12-13-9-20z" fill="#DB1A6B" />
      <path d="M90 50c2-4 6-5 9-4s4 5 2 9-6 5-9 4-4-5-2-9z" fill="#fff" />
    </>
  ),
  mason: (
    <>
      <path d="M8 72h104v36H8z" fill="#E4573D" />
      <path d="M8 90h104M42 72v18M78 72v18M24 90v18M60 90v18M96 90v18" stroke="#FFD9C9" strokeWidth="5" />
      <path d="M8 72h104v36H8z" />
      <path d="M20 58c14-6 30-7 52 0l-6 10H26z" fill="#B9C0D6" />
      <path d="M22 52l42-30 14 30z" fill="#E9EEFA" />
      <path d="M36 46l24-17" stroke="#fff" strokeWidth="5" />
      <path d="M68 34c6-6 10-8 14-8" />
      <path d="M81 20l24-8 5 11-24 10z" fill="#FFCB2E" />
    </>
  ),
  ac: (
    <>
      <path d="M10 22h100v40a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#fff" />
      <path d="M22 54h76" />
      <path d="M22 34h30" stroke="#C9D2EA" strokeWidth="5" />
      <circle cx="94" cy="36" r="5" fill="#0B7F46" />
      <path d="M34 80c-6 8 6 12 0 22M60 80c-6 10 6 14 0 26M86 80c-6 8 6 12 0 22" stroke="#2E9FE6" strokeWidth="6" />
    </>
  ),
  cleaner: (
    <>
      <path d="M92 10L74 66" stroke={INK} strokeWidth="11" />
      <path d="M92 10L74 66" stroke="#D98A3D" strokeWidth="4" />
      <path d="M62 62l24 7c4 12 4 24-2 38l-40-10c8-9 14-20 18-35z" fill="#FFCB2E" />
      <path d="M66 74l-8 24M75 77l-4 25" strokeWidth="3" />
      <path d="M12 58h44l-6 48H18z" fill="#DB1A6B" />
      <path d="M12 58c4-20 40-20 44 0" />
      <path d="M22 70l3 24" stroke="#fff" strokeWidth="5" />
      <circle cx="24" cy="50" r="8" fill="#fff" /><circle cx="40" cy="46" r="10" fill="#fff" />
    </>
  ),
  van: (
    <>
      <path d="M44 34h26v22H44zM22 40h24v16H22z" fill="#D98A3D" />
      <path d="M50 42h14M28 47h10" strokeWidth="3" />
      <path d="M8 56h68v11H8z" fill="#DB1A6B" />
      <path d="M76 61h10l12-26h10M86 61l12 27M92 47l6 41" />
      <path d="M78 42h14" strokeWidth="6" />
      <circle cx="28" cy="86" r="18" fill="#fff" /><circle cx="98" cy="88" r="16" fill="#fff" />
      <path d="M28 68v36M10 86h36M15 73l26 26M41 73L15 99M98 72v32M82 88h32" strokeWidth="2.5" />
      <circle cx="28" cy="86" r="4" fill="#FFCB2E" /><circle cx="98" cy="88" r="4" fill="#FFCB2E" />
    </>
  ),
  loader: (
    <>
      <path d="M10 60h48v46H10z" fill="#E9A65A" /><path d="M58 52h52v54H58z" fill="#D98A3D" />
      <path d="M30 14h50v46H30z" fill="#F3BD78" />
      <path d="M50 14h10v16H50zM29 60h10v14H29zM79 52h10v16H79z" fill="#fff" />
      <path d="M40 48h14M20 94h12M70 94h14" strokeWidth="3" />
    </>
  ),
  appliance: (
    <>
      <path d="M32 8h56a6 6 0 0 1 6 6v88a6 6 0 0 1-6 6H32a6 6 0 0 1-6-6V14a6 6 0 0 1 6-6z" fill="#E9EEFA" />
      <path d="M26 44h68M36 108v5M84 108v5" />
      <path d="M38 22v12M38 56v22" strokeWidth="6" />
      <path d="M84 18v16M84 54v36" stroke="#fff" strokeWidth="5" />
      <path d="M60 58v26M49 64l22 14M71 64L49 78" stroke="#2E9FE6" strokeWidth="5" />
    </>
  ),
  welder: (
    <>
      <path d="M28 14h48c10 0 14 8 14 18v28c0 20-14 34-38 34S14 80 14 60V32c0-10 4-18 14-18z" fill="#4A4E8A" />
      <path d="M26 34h52v20H26z" fill="#0F7A5A" />
      <path d="M34 40h14" stroke="#9FF0D0" strokeWidth="5" />
      <path d="M40 72h24M44 81h16" />
      <path d="M94 68l4 12 12-4-7 10 11 7-13 1 2 13-9-9-9 9 2-13-13-1 11-7-7-10 12 4z" fill="#FFCB2E" />
    </>
  ),
  mechanic: (
    <>
      <circle cx="46" cy="70" r="38" fill="#4A4E8A" />
      <circle cx="46" cy="70" r="21" fill="#E9EEFA" />
      <path d="M46 49v42M25 70h42M31 55l30 30M61 55L31 85" strokeWidth="3" />
      <circle cx="46" cy="70" r="6" fill="#FFCB2E" />
      <path d="M58 82l30-38c-5-10-1-22 12-27l-5 14 9 8 12-7c1 14-9 22-20 20L68 90c-3 4-8 4-11 1s-2-6 1-9z" fill="#B9C0D6" />
    </>
  ),
};

export function Thing({ id, size, className }: { id: TradeId; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden="true"
      fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      {ART[id]}
    </svg>
  );
}
