/** Searching and paging, for the admin's lists. */
import type { Model, QueryFilter } from "mongoose";
import { z } from "zod";
import { AREAS } from "../lib/areas.ts";
import { toEnDigits } from "../lib/phone.ts";
import { TRADES } from "../lib/trades.ts";

export const ON_A_PAGE = 20;
export const Look = z.object({ q: z.string().trim().max(80).default(""), show: z.string().max(20).default("all"), page: z.coerce.number().int().min(1).max(100_000).catch(1) });
export type Looked = z.infer<typeof Look>;

/** Finds the typed words anywhere in a text, whatever signs are in them. */
export const contains = (q: string) => new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
/** A person by name, by id, or by any part of the number, typed as 01712…, +8801712… or ০১৭১২…. */
export function personWords(q: string): object[] {
  const d = toEnDigits(q).replace(/\D/g, "").replace(/^(?:00)?880(?=1)/, "").replace(/^0(?=1)/, "");
  return [{ _id: q }, { name: contains(q) }, ...(d.length > 2 && !/\p{L}/u.test(q) ? [{ phone: contains(d) }] : [])];
}

/** Each typed word, with the kinds of work and the areas it could mean: "plumber mirpur", "পানির মিস্ত্রি". */
export const meanings = (q: string) => q.split(/\s+/).filter(Boolean).map((word) => {
  const has = contains(word), means = (x: { en: string; bn: string }) => has.test(x.en) || has.test(x.bn);
  return { has, trades: TRADES.filter(means).map((x) => x.id), areas: AREAS.filter(means).map((x) => x.id) };
});

/** One page of a list. Asking past the end gives the last page, because it may have just emptied. */
export async function pageOf<T>(m: Model<T>, filter: QueryFilter<T>, page: number, sort: Record<string, 1 | -1> = { createdAt: -1, _id: 1 }, fields = "") {
  const total = await m.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / ON_A_PAGE)), at = Math.min(page, pages);
  const rows = (await m.find(filter, fields).sort(sort).skip((at - 1) * ON_A_PAGE).limit(ON_A_PAGE).lean()) as T[];
  return { rows, total, page: at, pages };
}
