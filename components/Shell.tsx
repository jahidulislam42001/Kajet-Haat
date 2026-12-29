"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { refresh, useStore } from "@/lib/store";
import { Icon } from "./Icons";

export function Logo() {
  return (
    <svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">
      <path d="M14 0h36a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14H14A14 14 0 0 1 0 50V14A14 14 0 0 1 14 0z" fill="#E9A63C" />
      <path d="M15 30h34v21H37V40a5 5 0 0 0-10 0v11H15z" fill="#0C2D35" />
      <path d="M16 13h32l6 13H10z" fill="#0C2D35" /><path d="M10 26h11a5.500 5.500 0 0 1-11 0zM32 26h11a5.500 5.500 0 0 1-11 0z" fill="#0C2D35" /><path d="M21 26h11a5.500 5.500 0 0 1-11 0zM43 26h11a5.500 5.500 0 0 1-11 0z" fill="#FFF6E4" />
    </svg>
  );
}

export function Header() {
  const path = usePathname();
  const s = useStore();
  const work = s?.worker ? "/work" : "/join";
  const waiting = s?.jobs.filter((j) => j.status === "open" || j.status === "accepted").length ?? 0;
  const links = [
    { href: "/", name: "home", text: "হোম", on: path === "/" || path.startsWith("/find") || path.startsWith("/hire") },
    { href: "/me", name: "list", text: "আমার ডাকা কাজ", on: path === "/me" || path.startsWith("/job"), dot: waiting > 0 },
    { href: work, name: "work", text: s?.worker ? "আমার আয়" : "কাজ চাই", on: path === "/work" || path === "/join" },
  ];
  return (
    <>
      <header className="top">
        <Link href="/" className="brand" aria-label={`${BRAND.name}, হোম`}><Logo /><b>{BRAND.name}</b></Link>
        <nav aria-label="প্রধান মেনু">
          {links.map((l) => (
            <Link key={l.name} href={l.href} aria-current={l.on ? "page" : undefined}>
              <span className="nav-icon"><Icon name={l.name} size={28} />{l.dot && <i aria-label="চলতি কাজ আছে" />}</span>{l.text}
            </Link>
          ))}
        </nav>
      </header>
    </>
  );
}

/** In place of a page that needs the server, when the server cannot be reached. */
export function NoNet({ retry = refresh, text }: { retry?: () => unknown; text?: string }) {
  return (
    <section className="page narrow empty">
      <h1>এখন দেখানো যাচ্ছে না</h1><p>{text || "ইন্টারনেট চালু আছে কি না দেখে আবার চেষ্টা করুন।"}</p>
      <button type="button" className="btn main" onClick={() => void retry()}>আবার চেষ্টা করুন</button>
    </section>
  );
}

/** One question on one screen, with how far along you are. */
export function Ask({ step, of, onBack, title, children, foot, art }: {
  step: number; of: number; onBack: () => void; title: string; children: React.ReactNode; foot?: React.ReactNode; art?: React.ReactNode;
}) {
  return (
    <section className="ask" key={step}>
      <div className="ask-top">
        <button type="button" className="round" onClick={onBack} aria-label="আগের ধাপে যান"><Icon name="back" size={28} /></button>
        <div className="bar" role="img" aria-label={`ধাপ ${step}, মোট ${of}`}>{Array.from({ length: of }, (_, i) => <i key={i} data-on={i < step || undefined} />)}</div>
      </div>
      <div className="ask-head">{art}<h1>{title}</h1></div>
      <div className="ask-body">{children}</div>
      {foot && <div className="ask-foot">{foot}</div>}
    </section>
  );
}
