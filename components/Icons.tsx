/** Small signs used on buttons. Always next to words, never alone, except the speaker and the microphone. */
const P: Record<string, React.ReactNode> = {
  speak: <><path d="M4 9.5v5h3.5L12 18.500v-13L7.500 9.500z" fill="currentColor" /><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.200 6.300a8 8 0 0 1 0 11.400" /></>,
  mic: <><rect x="9" y="3" width="6" height="11.500" rx="3" fill="currentColor" /><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" /></>,
  home: <path d="M4 11.500L12 4.500l8 7M6 10v9.500h4.500V14.500h3v5H18V10" />,
  list: <><rect x="4.500" y="3.500" width="15" height="17" rx="2.500" /><path d="M8.500 9h7M8.500 13h7M8.500 17h4" /></>,
  work: <><path d="M14.500 6.500a4.300 4.300 0 0 1 5.500-2.700l-2.600 2.700 2 2L22 6a4.300 4.300 0 0 1-5.500 5.200L8 19.700a2.200 2.200 0 0 1-3.200-3.200z" transform="translate(-1.500 0)" /></>,
  back: <path d="M14.500 5.500L8 12l6.500 6.500" />,
  pin: <><path d="M12 21c5-5.500 7-8.700 7-11.500a7 7 0 0 0-14 0C5 12.300 7 15.500 12 21z" /><circle cx="12" cy="9.500" r="2.500" fill="currentColor" /></>,
  phone: <path d="M6 3.500h3l1.500 4.500-2 1.500a11 11 0 0 0 6 6l1.500-2 4.500 1.500v3A2.500 2.500 0 0 1 18 20.500 14.500 14.500 0 0 1 3.500 6 2.500 2.500 0 0 1 6 3.500z" fill="currentColor" />,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  close: <path d="M6.500 6.500l11 11M17.500 6.500l-11 11" />,
  camera: <><path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z" /><circle cx="12" cy="13" r="3.300" /></>,
  down: <path d="M6.500 9.500L12 15l5.500-5.500" />,
  stop: <rect x="7" y="7" width="10" height="10" rx="1.500" fill="currentColor" />,
  play: <path d="M8 5.500v13l10.500-6.500z" fill="currentColor" />,
  people: <><circle cx="8.500" cy="8.500" r="3.200" /><circle cx="16.500" cy="9.500" r="2.500" /><path d="M2.500 19c0-4 2.500-6 6-6s6 2 6 6M16 13.500c3.200 0 5.500 1.700 5.500 5" /></>,
};
export function Icon({ name, size = 24 }: { name: keyof typeof P & string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor"
      strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{P[name]}</svg>
  );
}

/** Happy, all right, unhappy. */
export function Face({ mood, size }: { mood: 1 | 2 | 3; size?: number }) {
  const fill = { 3: "#5ED29C", 2: "#FFCB2E", 1: "#F58A8A" }[mood];
  const mouth = { 3: "M36 58c4 20 44 20 48 0z", 2: "M40 72h40", 1: "M40 80c8-16 32-16 40 0" }[mood];
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" fill="none" stroke="#221A57" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="60" cy="60" r="50" fill={fill} />
      <circle cx="42" cy="46" r="5" fill="#221A57" stroke="none" /><circle cx="78" cy="46" r="5" fill="#221A57" stroke="none" />
      <path d={mouth} fill={mood === 3 ? "#fff" : "none"} />
    </svg>
  );
}

/** When should the worker come: now, today, tomorrow. */
export function DayArt({ day }: { day: "now" | "today" | "tomorrow" }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="#221A57" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round">
      {day === "now" && <><circle cx="60" cy="66" r="42" fill="#fff" /><path d="M60 66V40M60 66l18 10" strokeWidth="7" /><path d="M50 12h20M60 12v12M94 30l8-8" /><circle cx="60" cy="66" r="4" fill="#DB1A6B" /></>}
      {day === "today" && <><circle cx="60" cy="60" r="24" fill="#FFCB2E" /><path d="M60 12v12M60 96v12M12 60h12M96 60h12M26 26l9 9M85 85l9 9M94 26l-9 9M35 85l-9 9" strokeWidth="7" /></>}
      {day === "tomorrow" && <><path d="M8 88h104M24 104h72" strokeWidth="6" /><path d="M32 88a28 28 0 0 1 56 0z" fill="#F7A145" /><path d="M60 44V32M22 58l9 7M98 58l-9 7" strokeWidth="6" /><path d="M86 10c-9 2-13 12-8 20s15 8 21 2c-10 0-16-11-13-22z" fill="#C79BEE" /></>}
    </svg>
  );
}
