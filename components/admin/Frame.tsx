"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { look, setLang, useDoor, useWords } from "@/lib/admin";
import { Icon } from "../Icons";
import { Skyline } from "../House";
import { Logo } from "../Shell";
import { Broken, Initial } from "./Bits";
import { Enter } from "./Enter";

const PAGES: Record<string, [en: string, bn: string]> = {
  "/admin": ["Overview", "এক নজরে"], "/admin/people": ["People", "মানুষ"], "/admin/jobs": ["Jobs", "কাজ"], "/admin/database": ["Database", "ডাটাবেজ"], "/admin/log": ["Log", "লগ"],
  "/admin/me": ["My profile", "আমার প্রোফাইল"], "/admin/signup": ["Sign up", "সাইন আপ"], "/admin/request": ["New admin", "নতুন অ্যাডমিন"], "/admin/password": ["Set a new password", "নতুন পাসওয়ার্ড দিন"],
};
const MENU = [["/admin", "book"], ["/admin/people", "people"], ["/admin/jobs", "work"], ["/admin/database", "store"], ["/admin/log", "now"]];
/** Pages for somebody who is not an admin yet, or who came from an email. */
const OPEN = ["/admin/signup", "/admin/request", "/admin/password"];

/** English or Bangla, on every admin page. Each browser remembers its own. */
function Tongue() {
  const { lang } = useWords();
  return (
    <div className="tongue" role="group" aria-label="Language, ভাষা">
      {([["en", "EN", "English"], ["bn", "বাং", "বাংলা"]] as const).map(([id, short, name]) => <button type="button" key={id} lang={id} aria-label={name} aria-pressed={lang === id} onClick={() => setLang(id)}>{short}</button>)}
    </div>
  );
}

/** The admin's side has an indigo frame of its own, so it is never mistaken for the public side. On a computer the menu stands on the left. */
export function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { door, trouble } = useDoor();
  const { t, lang, brand } = useWords();
  const me = door?.me;
  const at = me ? "in" : door || OPEN.includes(path) ? "gate" : "wait";
  const outside = door && !me && !OPEN.includes(path);
  const title = `${outside ? t("Log in", "লগ ইন") : t(...(PAGES[path] ?? PAGES["/admin"]))} | ${t(`${brand} admin`, `${brand} অ্যাডমিন`)}`;
  useEffect(() => {
    // Next writes the page's English title a moment after a page has loaded, so ours is put back whenever that happens.
    const say = () => { if (location.pathname.startsWith("/admin") && document.title !== title) document.title = title; };
    const watch = new MutationObserver(say);
    say(); watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [title]);
  useEffect(() => { document.documentElement.lang = lang; return () => { document.documentElement.lang = "bn"; }; }, [lang]); // the public side is in Bangla
  return (
    <div className="office" data-at={at}>
      <a className="skip" href="#admin">{t("Skip to the page", "মূল অংশে যান")}</a>
      <header className="top neel">
        <Link href="/" className="brand" aria-label={t(`${brand}, home`, `${brand}, হোম`)}><Logo /><b>{brand}</b></Link>
        {me && (
          <nav aria-label={t("Admin menu", "অ্যাডমিন মেনু")} className="five">
            {MENU.map(([href, icon]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}><span className="nav-icon"><Icon name={icon} size={26} /></span>{t(...PAGES[href])}</Link>)}
          </nav>
        )}
        <Tongue />
        {at === "gate" && <><p className="welcome">{t("Where the workers, customers and jobs are looked after.", "এখান থেকেই মিস্ত্রি, ক্রেতা আর কাজের দেখাশোনা হয়।")}</p><Skyline /></>}
        {me && <Link href="/admin/me" className="mine" aria-label={`${me.name}, ${t(...PAGES["/admin/me"])}`} aria-current={path === "/admin/me" ? "page" : undefined}><Initial name={me.name} photo={me.photo} /><span className="mine-words"><b>{me.name}</b><span>{me.role || t(...PAGES["/admin/me"])}</span></span></Link>}
      </header>
      <div className="inside" id="admin" tabIndex={-1}>
        {OPEN.includes(path) ? children : trouble ? <Broken text={trouble} retry={look} /> : !door ? <section className="page narrow" aria-busy="true"><p role="status">{t("Please wait…", "একটু অপেক্ষা করুন…")}</p></section> : me ? children : <Enter door={door} />}
      </div>
    </div>
  );
}
