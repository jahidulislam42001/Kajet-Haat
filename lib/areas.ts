/**
 * Where the platform works. Start small: keep one or two areas here for a real launch,
 * and add the next one when the first is busy.
 */
export type Area = { id: string; bn: string; en: string; lat: number; lng: number };

export const AREAS: Area[] = [
  { id: "mirpur", bn: "মিরপুর", en: "Mirpur", lat: 23.8069, lng: 90.3687 },
  { id: "mohammadpur", bn: "মোহাম্মদপুর", en: "Mohammadpur", lat: 23.7658, lng: 90.3584 },
  { id: "dhanmondi", bn: "ধানমন্ডি", en: "Dhanmondi", lat: 23.7461, lng: 90.3742 },
  { id: "uttara", bn: "উত্তরা", en: "Uttara", lat: 23.8759, lng: 90.3795 },
  { id: "gulshan", bn: "গুলশান", en: "Gulshan", lat: 23.7925, lng: 90.4078 },
  { id: "badda", bn: "বাড্ডা", en: "Badda", lat: 23.7805, lng: 90.4267 },
  { id: "farmgate", bn: "ফার্মগেট", en: "Farmgate", lat: 23.7561, lng: 90.3872 },
  { id: "jatrabari", bn: "যাত্রাবাড়ী", en: "Jatrabari", lat: 23.7104, lng: 90.4348 },
];

export const areaById = (id: string | undefined): Area | undefined => AREAS.find((a) => a.id === id);

/** Nearest area to a phone's location, or null when the phone is more than 12 km from all of them. */
export function nearestArea(lat: number, lng: number): Area | null {
  let best: Area | null = null;
  let bestKm = 12;
  for (const a of AREAS) {
    const x = (a.lng - lng) * Math.cos((lat * Math.PI) / 180);
    const km = Math.hypot(x, a.lat - lat) * 111.2;
    if (km < bestKm) { best = a; bestKm = km; }
  }
  return best;
}
