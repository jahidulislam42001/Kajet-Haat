const INK = "#221A57";
const SKIN = ["#C98A5B", "#B87647", "#D9A06F", "#9E6238"];
const SHIRT = ["#DB1A6B", "#0B7F46", "#2E77D0", "#E9702A", "#6A4BD8", "#12909E"];
const CLOTH = ["#E43D3D", "#0F9A6A", "#2E77D0"];

/** A drawn face. The same number always gives the same person. 1000 and above are women. */
export function Portrait({ look, photo, className }: { look: number; photo?: string | null; className?: string }) {
  if (photo) return <img src={photo} alt="" className={className} style={{ objectFit: "cover" }} />;
  const woman = look >= 1000;
  const n = look % 1000;
  const skin = SKIN[n % 4];
  const shirt = SHIRT[(n >> 2) % 6];
  const hair = n % 7 === 0 ? "#8D8AA8" : "#241B3A";
  const style = (n >> 3) % 5;
  const beard = (n >> 4) % 4;
  const cloth = CLOTH[(n >> 5) % 3];

  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true"
      fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
      {woman && <path d="M60 10c-24 0-34 18-34 42 0 20-6 38-14 72h96c-8-34-14-52-14-72 0-24-10-42-34-42z" fill={shirt} />}
      <path d="M12 124c1-24 14-34 34-37h28c20 3 33 13 34 37z" fill={shirt} />
      <path d="M49 72h22v16c0 6-5 10-11 10s-11-4-11-10z" fill={skin} />
      {!woman && <path d="M46 87l14 14 14-14" fill={skin} />}
      {!woman && <><path d="M30 56c-6-2-8 10 1 12M90 56c6-2 8 10-1 12" fill={skin} /></>}
      <path d="M30 46c0-20 12-30 30-30s30 10 30 30v10c0 18-13 30-30 30S30 74 30 56z" fill={skin} />

      {/* hair or cap */}
      {woman && (
        <>
          <path d="M31 48c2-18 14-26 29-26s27 8 29 26c-8-3-20-10-29-22-7 12-19 19-29 22z" fill={hair} />
          <path d="M28 62C24 30 40 12 60 12s36 18 32 50c0-22-10-42-32-42S28 40 28 62z" fill={shirt} />
          {n % 2 === 1 && <circle cx="60" cy="42" r="3" fill="#E4143C" stroke="none" />}
        </>
      )}
      {!woman && style === 0 && <path d="M29 48C25 24 40 10 60 10s36 12 31 38c-3-8-6-13-10-16-12 4-30 4-42-1-5 4-8 9-10 17z" fill={hair} />}
      {!woman && style === 1 && <path d="M29 48c-4-22 8-38 32-38 22 0 34 14 30 38-3-9-6-14-12-18-14 2-26-1-34-7-3 10-9 14-16 25z" fill={hair} />}
      {!woman && style === 2 && (
        <><path d="M29 50c0-6 1-10 3-14h56c2 4 3 8 3 14l-4-6H33z" fill={hair} /><path d="M30 38c0-18 12-28 30-28s30 10 30 28c-18-5-42-5-60 0z" fill="#fff" /></>
      )}
      {!woman && style === 3 && (
        <><path d="M29 50l2-14h58l2 14-5-7H34z" fill={hair} /><path d="M30 37c0-18 12-28 30-28s30 10 30 28z" fill="#FFCB2E" /><path d="M24 37h72" strokeWidth="7" /><path d="M54 10v15M66 10v15" /></>
      )}
      {!woman && style === 4 && <path d="M29 48c-6-6-2-14 2-16 0-10 8-14 14-14 4-8 16-10 22-5 8-3 18 2 19 10 8 4 9 16 5 25-3-8-5-10-9-13-14 3-30 3-42 0-5 3-8 6-11 13z" fill={hair} />}

      {/* face */}
      <path d="M41 47c3-3 8-3 11 0M68 47c3-3 8-3 11 0" stroke={hair} strokeWidth="4" />
      <circle cx="47" cy="56" r="3" fill={INK} stroke="none" /><circle cx="73" cy="56" r="3" fill={INK} stroke="none" />
      <path d="M60 57c-1 4-4 6-1 8" strokeWidth="3" />
      {!woman && beard === 1 && <path d="M33 62c2 16 13 24 27 24s25-8 27-24c-4 6-9 7-15 6-8-4-16-4-24 0-6 1-11 0-15-6z" fill={hair} />}
      <path d={woman ? "M50 72c5 6 15 6 20 0" : "M49 72c6 8 16 8 22 0"} fill="#fff" strokeWidth="3" />
      {!woman && (beard === 2 || beard === 1) && <path d="M46 69c4-5 10-5 14-2 4-3 10-3 14 2-5 1-10 1-14-1-4 2-9 2-14 1z" fill={hair} strokeWidth="2" />}
      {woman && <circle cx="64" cy="64" r="2.2" fill="#FFCB2E" stroke="none" />}

      {/* gamcha, the checked cloth workers carry */}
      {!woman && beard !== 3 && (
        <>
          <path d="M78 88c8 2 14 5 18 9l-6 27H70z" fill={cloth} />
          <path d="M84 91l-6 33M92 96l-7 28M75 104l18 3M73 114l18 3" stroke="#fff" strokeWidth="2.4" />
          <path d="M78 88c8 2 14 5 18 9l-6 27H70z" />
        </>
      )}
    </svg>
  );
}
