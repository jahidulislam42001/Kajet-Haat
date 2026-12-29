/** Small signs used on buttons. Always next to words, except the speaker and the microphone. */
const P: Record<string, React.ReactNode> = {
  speak: <><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor" stroke="none" /><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.200 6.300a8 8 0 0 1 0 11.400" /></>,
  mic: <><rect x="9" y="3" width="6" height="11.500" rx="3" fill="currentColor" stroke="none" /><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" /></>,
  home: <path d="M4 11.500L12 4.500l8 7M6 10v9.500h4.500V14.500h3v5H18V10" />,
  list: <><rect x="4.500" y="3.500" width="15" height="17" rx="2" /><path d="M8.500 9h7M8.500 13h7M8.500 17h4" /></>,
  work: <><rect x="3.500" y="7.500" width="17" height="12" rx="2" /><path d="M8.500 7.500V5.500a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v2M3.500 12.500h17M12 11.500v2.500" /></>,
  back: <path d="M14.500 5.500L8 12l6.500 6.500" />,
  pin: <><path d="M12 21c5-5.500 7-8.700 7-11.500a7 7 0 0 0-14 0C5 12.300 7 15.500 12 21z" /><circle cx="12" cy="9.500" r="2.300" fill="currentColor" stroke="none" /></>,
  phone: <path d="M6 3.500h3l1.500 4.500-2 1.500a11 11 0 0 0 6 6l1.500-2 4.500 1.500v3A2.500 2.500 0 0 1 18 20.500 14.500 14.500 0 0 1 3.500 6 2.500 2.500 0 0 1 6 3.500z" fill="currentColor" stroke="none" />,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  close: <path d="M6.500 6.500l11 11M17.500 6.500l-11 11" />,
  camera: <><path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z" /><circle cx="12" cy="13" r="3.300" /></>,
  down: <path d="M6.500 9.500L12 15l5.500-5.500" />,
  stop: <rect x="7" y="7" width="10" height="10" rx="1.500" fill="currentColor" stroke="none" />,
  people: <><circle cx="8.500" cy="8.500" r="3.200" /><circle cx="16.500" cy="9.500" r="2.500" /><path d="M2.500 19c0-4 2.500-6 6-6s6 2 6 6M16 13.500c3.200 0 5.500 1.700 5.500 5" /></>,
  up: <path d="M8 10.500V20H4.500v-9.500zM8 11l4-7.500c2 0 2.800 1.500 2.400 3.200L13.800 9.500H19a1.800 1.800 0 0 1 1.700 2.200l-1.500 6.600a2.200 2.200 0 0 1-2.200 1.700H8" />,
  book: <><path d="M6.500 3.500H19v17H6.500A2 2 0 0 1 4.500 18.500v-13a2 2 0 0 1 2-2zM8.500 3.500v17" /><path d="M11.500 8.500h4.500M11.500 12h4.500" /></>,
  store: <><ellipse cx="12" cy="6" rx="7.500" ry="2.700" /><path d="M4.500 6v12c0 1.500 3.400 2.700 7.500 2.700s7.500-1.200 7.500-2.700V6M4.500 12c0 1.500 3.400 2.700 7.500 2.700s7.500-1.200 7.500-2.700" /></>,
  search: <><circle cx="10.500" cy="10.500" r="6.500" /><path d="M15.500 15.500L20.500 20.500" /></>,
  now: <><circle cx="12" cy="12" r="8.500" /><path d="M12 7v5l3.500 2" /></>,
  today: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800" /></>,
  tomorrow: <><path d="M3 18.500h18M7 15a5 5 0 0 1 10 0M12 4v4M9.500 6L12 3.500 14.500 6M4.500 10.500L6 12M19.500 10.500L18 12" /></>,
};
export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor"
      strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round">{P[name]}</svg>
  );
}

/** Happy, all right, unhappy. */
export function Face({ mood, size }: { mood: 1 | 2 | 3; size?: number }) {
  const [back, line] = { 3: ["#dcefe6", "#0b5d4b"], 2: ["#fbefd6", "#8a5a10"], 1: ["#fae3e0", "#a32a1e"] }[mood];
  const mouth = { 3: "M16 28.500c3.500 6 12.500 6 16 0", 2: "M17 31h14", 1: "M16 33c3.500-6 12.500-6 16 0" }[mood];
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" fill="none" stroke={line} strokeWidth="2.400" strokeLinecap="round">
      <circle cx="24" cy="24" r="22" fill={back} stroke="none" /><path d="M17.500 18v2.500M30.500 18v2.500" strokeWidth="3" /><path d={mouth} />
    </svg>
  );
}
