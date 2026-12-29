"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { askAdmin, FIRST_THEME, look, setLang, setTheme, useDoor, useTheme, useWords } from "@/lib/admin";
import { Skyline } from "../House";
import { Logo } from "../Shell";
import { Broken, Initial } from "./Bits";
import { Enter } from "./Enter";
import { Menu, Notes, say } from "./Menu";
import { Sign } from "./Sign";

const PAGES: Record<string, [en: string, bn: string]> = {
  "/admin": ["Dashboard", "ড্যাশবোর্ড"], "/admin/people": ["People", "মানুষ"], "/admin/jobs": ["Jobs", "কাজ"], "/admin/contacts": ["Contacts", "যোগাযোগ"], "/admin/database": ["Database", "ডাটাবেজ"], "/admin/log": ["Activity log", "কাজের লগ"],
  "/admin/me": ["My profile", "আমার প্রোফাইল"], "/admin/signup": ["Sign up", "সাইন আপ"], "/admin/request": ["New admin", "নতুন অ্যাডমিন"], "/admin/password": ["Set a new password", "নতুন পাসওয়ার্ড দিন"],
};
const MENU = [["/admin", "board"], ["/admin/people", "people"], ["/admin/jobs", "jobs"], ["/admin/contacts", "contacts"]], REST = [["/admin/database", "store"], ["/admin/log", "log"]];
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
const leave = () => askAdmin("DELETE", "login").catch((e) => say(e.message, true));

/** The admin's side has an indigo frame of its own, so it is never mistaken for the public side. On a computer the menu stands on the left, on a phone it is at the bottom. */
export function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname(), theme = useTheme();
  const { door, trouble } = useDoor();
  const { t, lang, brand } = useWords();
  const me = door?.me;
  const at = me ? "in" : door || OPEN.includes(path) ? "gate" : "wait";
  const outside = door && !me && !OPEN.includes(path);
  const title = `${outside ? t("Log in", "লগ ইন") : t(...(PAGES[path] ?? PAGES["/admin"]))} | ${t(`${brand} admin`, `${brand} অ্যাডমিন`)}`;
  useEffect(() => {
    // Next writes the page's English title a moment after a page has loaded, so ours is put back whenever that happens.
    const put = () => { if (location.pathname.startsWith("/admin") && document.title !== title) document.title = title; };
    const watch = new MutationObserver(put);
    put(); watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [title]);
  useEffect(() => { document.documentElement.lang = lang; return () => { document.documentElement.lang = "bn"; }; }, [lang]); // the public side is in Bangla
  const link = (far?: boolean) => ([href, sign]: string[]) => <Link key={href} href={href} className={far ? "far" : undefined} aria-current={path === href ? "page" : undefined}><Sign name={sign} size={23} />{t(...PAGES[href])}</Link>;
  const shade = { text: theme === "dark" ? t("Light colours", "দিনের রং") : t("Dark colours", "রাতের রং"), icon: theme === "dark" ? "sun" : "moon", onPick: () => setTheme(theme === "dark" ? "light" : "dark") };
  return (
    <div className="office" data-at={at} data-theme={theme} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: FIRST_THEME }} />
      <a className="skip" href="#admin">{t("Skip to the page", "মূল অংশে যান")}</a>
      <header className="top neel">
        <Link href="/" className="brand" aria-label={t(`${brand}, home`, `${brand}, হোম`)}><Logo /><b>{brand}</b></Link>
        {me && (
          <nav aria-label={t("Admin menu", "অ্যাডমিন মেনু")} className="five">
            {MENU.map(link())}{REST.map(link(true))}
            <Menu label={t("More pages", "আরও পাতা")} className="nav-more" on={REST.some(([href]) => href === path)} items={[...REST.map(([href, icon]) => ({ text: t(...PAGES[href]), icon, href })), "line", shade, { text: t("Log out", "লগ আউট"), icon: "out", onPick: leave }]}><Sign name="dots" size={23} />{t("More", "আরও")}</Menu>
          </nav>
        )}
        <div className="switches"><Tongue /><button type="button" className="shade" onClick={shade.onPick} aria-label={shade.text} title={shade.text}><Sign name={shade.icon} size={20} /></button></div>
        {at === "gate" && <><p className="welcome">{t("Where the workers, customers and jobs are looked after.", "এখান থেকেই মিস্ত্রি, ক্রেতা আর কাজের দেখাশোনা হয়।")}</p><Skyline /></>}
        {me && (
          <div className="self">
            <Link href="/admin/me" className="mine" aria-label={`${me.name}, ${t(...PAGES["/admin/me"])}`} aria-current={path === "/admin/me" ? "page" : undefined}><Initial name={me.name} photo={me.photo} /><span className="mine-words"><b>{me.name}</b><span>{me.role || t(...PAGES["/admin/me"])}</span></span></Link>
            <button type="button" className="leave" onClick={leave} aria-label={t("Log out", "লগ আউট")} title={t("Log out", "লগ আউট")}><Sign name="out" size={20} /></button>
          </div>
        )}
      </header>
      <div className="inside" id="admin" tabIndex={-1}>
        {OPEN.includes(path) ? children : trouble ? <Broken text={trouble} retry={look} /> : !door ? <section className="page narrow" aria-busy="true"><p role="status">{t("Please wait…", "একটু অপেক্ষা করুন…")}</p></section> : me ? children : <Enter door={door} />}
      </div>
      <Notes />
    </div>
  );
}
