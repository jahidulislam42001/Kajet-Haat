const BN = "০১২৩৪৫৬৭৮৯";

export const toEnDigits = (s: string) => s.replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));
export const toBnDigits = (s: string | number) => String(s).replace(/\d/g, (d) => BN[Number(d)]);

/** Turns any common way of writing a Bangladeshi mobile number into +8801XXXXXXXXX, or null. */
export function normalizePhone(input: string): string | null {
  const d = toEnDigits(input).replace(/\D/g, "").replace(/^00/, "").replace(/^880/, "").replace(/^0/, "");
  return /^1[3-9]\d{8}$/.test(d) ? `+880${d}` : null;
}

/** +8801712345678 -> 01712-345678 */
export const showPhone = (p: string) => p.replace(/^\+880(\d{4})(\d{6})$/, "0$1-$2");
