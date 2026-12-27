/**
 * Light and material for every drawing: metal, wood, glass, cloth. Placed once per page,
 * so all the drawings share the same light.
 */
const V: Record<string, [number, string, number?][]> = {
  chrome: [[0, "#f8fbfb"], [0.32, "#c6d0d2"], [0.52, "#8b999e"], [0.72, "#dde4e5"], [1, "#77858a"]],
  steel: [[0, "#eef2f2"], [1, "#a5b1b5"]],
  dark: [[0, "#45535a"], [1, "#1b2529"]],
  wood: [[0, "#b98452"], [1, "#875a34"]],
  woodpale: [[0, "#dcb588"], [1, "#b88a5a"]],
  brick: [[0, "#b8604a"], [1, "#8f4030"]],
  white: [[0, "#ffffff"], [1, "#d5dedc"]],
  green: [[0, "#2a8069"], [1, "#0b4f41"]],
  amber: [[0, "#f8c566"], [1, "#d98d2b"]],
  red: [[0, "#c95343"], [1, "#94321f"]],
  water: [[0, "#8fc7dc"], [1, "#2f7898"]],
  straw: [[0, "#e2bd72"], [1, "#a97b33"]],
  card: [[0, "#d2a878"], [1, "#ae8152"]],
  dusk: [[0, "#17404e"], [0.7, "#7c8877"], [1, "#d99c5c"]],
  mirror: [[0, "#eef6f5"], [1, "#94b2b0"]],
  streak: [[0, "#4d6464", 0.42], [1, "#4d6464", 0]],
  chill: [[0, "#5aa9c6", 0.9], [1, "#5aa9c6", 0]],
  plaster: [[0, "#cfc6b8"], [1, "#a89d8d"]],
  sun: [[0, "#cf3b2a"], [0.55, "#d95a30"], [1, "#ee9d48"]],
  clay: [[0, "#c47a55"], [1, "#8a4630"]],
  slab: [[0, "#e3ded4"], [1, "#aaa397"]],
};
export function ArtDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
      <defs>
        {Object.entries(V).map(([id, stops]) => (
          <linearGradient key={id} id={`m-${id}`} x1="0" y1="0" x2="0" y2="1">
            {stops.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />)}
          </linearGradient>
        ))}
        <linearGradient id="m-tank" x1="0" x2="1"><stop offset="0" stopColor="#0f1718" /><stop offset=".3" stopColor="#46565a" /><stop offset=".55" stopColor="#263235" /><stop offset="1" stopColor="#0c1314" /></linearGradient>
        <linearGradient id="m-fridge" x1="0" x2="1"><stop offset="0" stopColor="#b3bec1" /><stop offset=".25" stopColor="#eef2f2" /><stop offset=".7" stopColor="#c8d1d3" /><stop offset="1" stopColor="#8f9da1" /></linearGradient>
        <pattern id="m-gamcha" width="12" height="12" patternUnits="userSpaceOnUse"><g transform="scale(.5)"><path d="M0 0h24v24H0z" fill="#b23a2c" /><path d="M0 2h24v4H0zM2 0h4v24H2z" fill="#f6ead6" opacity=".62" /><path d="M0 11h24v1.500H0zM11 0h1.500v24H11z" fill="#f0c25e" opacity=".85" /><path d="M0 17h24v4H0zM17 0h4v24h-4z" fill="#6f1d16" opacity=".45" /></g></pattern>
        <pattern id="m-kantha" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 0h16v16H0z" fill="#efe4cf" /><path d="M0 4h16M0 12h16" stroke="#c9b896" strokeWidth=".8" strokeDasharray="2 1.500" /><path d="M8 3.500c-3 3-3 6 0 9 3-3 3-6 0-9zM3.500 8c3-3 6-3 9 0-3 3-6 3-9 0z" fill="none" stroke="#b23a2c" strokeWidth="1.100" strokeDasharray="2 .8" /><circle cx="0" cy="8" r="1.300" fill="#1f6a7d" /><circle cx="16" cy="8" r="1.300" fill="#1f6a7d" /></pattern>
        <radialGradient id="m-glass" cx=".5" cy=".42" r=".62"><stop offset="0" stopColor="#fffbe9" /><stop offset=".5" stopColor="#ffe19a" /><stop offset="1" stopColor="#eeb04a" /></radialGradient>
        <radialGradient id="m-glow"><stop offset="0" stopColor="#ffe2a0" stopOpacity=".85" /><stop offset=".5" stopColor="#ffd584" stopOpacity=".28" /><stop offset="1" stopColor="#ffd584" stopOpacity="0" /></radialGradient>
        <radialGradient id="m-tyre"><stop offset=".6" stopColor="#3b4448" /><stop offset=".86" stopColor="#23292c" /><stop offset="1" stopColor="#0f1315" /></radialGradient>
        <radialGradient id="m-damp"><stop offset="0" stopColor="#6d4c2c" stopOpacity=".5" /><stop offset="1" stopColor="#6d4c2c" stopOpacity="0" /></radialGradient>
      </defs>
    </svg>
  );
}
/** Paint made of one of the materials above. */
export const m = (id: string) => `url(#m-${id})`;
