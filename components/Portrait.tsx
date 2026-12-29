import { m } from "./ArtDefs";

const SKIN = [["#c99069", "#a87049"], ["#b77d57", "#94603c"], ["#d5a17c", "#b47f59"], ["#9c6845", "#7b4d30"]];
const SHIRT = [["#3f7467", "#28544a"], ["#5b7890", "#3f586c"], ["#a9803f", "#82602b"], ["#6d7f77", "#4d5c55"], ["#8d5a4c", "#6b4035"], ["#d9dfdc", "#b4bfba"]];
const BACK = ["#dfe9e4", "#e9e4d8", "#dde6ea", "#e6e8e2"];

/**
 * The worker's own photo. Until there is one, a quiet figure stands in for it.
 * Working men wear a gamcha. The same number always gives the same figure; 1000 and above are women.
 */
export function Portrait({ look, photo, className }: { look: number; photo?: string | null; className?: string }) {
  if (photo) return <img src={photo} alt="" className={className ? `photo ${className}` : "photo"} />;
  const woman = look >= 1000;
  const n = look % 1000;
  const [skin, skinDark] = SKIN[n % 4];
  const [shirt, shirtDark] = SHIRT[(n >> 2) % 6];
  const hair = n % 7 === 0 ? "#8a8d8c" : "#231c1a";
  const style = (n >> 3) % 4;
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <path d="M0 0h120v120H0z" fill={BACK[(n >> 5) % 4]} />
      {woman && <path d="M60 16c-23 0-31 17-31 38 0 18-5 34-13 66h88c-8-32-13-48-13-66 0-21-8-38-31-38z" fill={shirt} />}
      <path d="M10 124c1-23 15-32 36-36h28c21 4 35 13 36 36z" fill={shirt} />
      <path d="M74 88c21 4 35 13 36 36H78c4-12 2-26-4-36z" fill={shirtDark} opacity=".7" />
      <path d="M50 70h20v19c-3 7-17 7-20 0z" fill={skinDark} />
      {!woman && <path d="M46 88l4-3c4 9 16 9 20 0l4 3-8 14-6-6-6 6z" fill={shirtDark} />}
      {!woman && n % 5 < 3 && <><path d="M47 82l6 6c-8 9-9 21-9 36H26c0-18 5-33 21-42zM73 82l-6 6c8 9 9 21 9 36h18c0-18-5-33-21-42z" fill={m("gamcha")} /><path d="M53 88c-8 9-9 21-9 36h-4c0-16 3-28 10-37zM67 88c8 9 9 21 9 36h4c0-16-3-28-10-37z" fill="#3d100b" opacity=".3" /></>}
      <path d="M41 46c0-15 7-24 19-24s19 9 19 24v8c0 14-9 25-19 25S41 68 41 54z" fill={skin} />
      <path d="M66 23c9 3 13 11 13 23v8c0 14-9 25-19 25 9-5 13-14 13-27 0-12-2-22-7-29z" fill={skinDark} opacity=".55" />
      {!woman && <path d="M41 50c-4-1-5 8 0 10M79 50c4-1 5 8 0 10" fill={skinDark} />}
      {woman && (
        <>
          <path d="M41 46c2-13 9-19 19-19s17 6 19 19c-8-2-14-7-19-14-5 7-11 12-19 14z" fill={hair} />
          <path d="M40 72c-5-29 0-50 20-50s25 21 20 50c8-4 11-12 11-20 0-22-10-37-31-37S29 30 29 52c0 8 3 16 11 20z" fill={shirt} />
          <path d="M80 72c8-4 11-12 11-20 0-20-8-34-24-37 13 8 17 30 13 57z" fill={shirtDark} opacity=".55" />
        </>
      )}
      {!woman && style === 0 && <path d="M40 48c-3-19 6-30 20-30s23 11 20 30c-2-7-4-11-8-14-9 3-17 2-24-1-4 3-7 8-8 15z" fill={hair} />}
      {!woman && style === 1 && <path d="M40 47c-2-17 5-29 21-29 15 0 22 12 19 29-2-6-5-10-8-13-9 1-16-1-21-5-3 7-9 9-11 18z" fill={hair} />}
      {!woman && style === 2 && <><path d="M40 48l1-12h38l1 12-4-7H44z" fill={hair} /><path d="M40 37c0-14 8-21 20-21s20 7 20 21c-12-3-28-3-40 0z" fill="#f4f6f5" /><path d="M68 18c8 3 12 9 12 19l-10-2c1-7 1-12-2-17z" fill="#cdd6d2" /></>}
      {!woman && style === 3 && <><path d="M41 47l1-9h36l1 9-3-5H44z" fill={hair} /><path d="M39 36c0-13 9-21 21-21s21 8 21 21z" fill="#e3a03b" /><path d="M67 16c9 3 14 10 14 20H71c1-8 0-14-4-20z" fill="#b87a22" /><path d="M35 35h50a2.500 2.500 0 0 1 0 5H35a2.500 2.500 0 0 1 0-5z" fill="#c98a2c" /></>}
      {!woman && (n >> 4) % 3 === 0 && <path d="M41 56c1 17 9 26 19 26s18-9 19-26c-3 7-7 9-11 9-5-2-11-2-16 0-4 0-8-2-11-9z" fill={hair} opacity=".92" />}
    </svg>
  );
}
