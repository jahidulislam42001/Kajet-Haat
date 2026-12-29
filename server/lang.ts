/** Which language the answer to the current request is in. Bangla everywhere, except that the admin's side may ask for English. */
import { AsyncLocalStorage } from "node:async_hooks";
import { WORDS, type Lang } from "../lib/admin-words.ts";

const asked = new AsyncLocalStorage<Lang>();
export const inLang = <T,>(lang: Lang, work: () => T) => asked.run(lang, work);
export const langNow = (): Lang => asked.getStore() ?? "bn";
export const words = () => WORDS[langNow()];
export const t = (en: string, bn: string) => words().t(en, bn);
/** For zod, which would otherwise fix the language when the file is loaded. */
export const says = (en: string, bn: string) => ({ error: () => t(en, bn) });
