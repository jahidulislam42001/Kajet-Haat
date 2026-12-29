"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { refresh, useStore } from "@/lib/store";
import { Icon } from "./Icons";

/** The pin without its dark tile, because the header is already that colour. The full icon is app/icon.svg. */
export function Logo() {
  return (
    <svg viewBox="11 5 42 56" width="33" height="44" aria-hidden="true">
      <path d="M32 60C24.5 50 11.5 41.5 11.5 26.5A20.5 20.5 0 0 1 52.5 26.5C52.5 41.5 39.5 50 32 60z" fill="#E9A63C" />
      <g transform="translate(11.52 5.36) scale(.64)">
        <path d="M15.5 29h33v23.5h-33z" fill="#FFF3DC" />
        <path d="M6 36.5C11.5 32.5 14 26 16.5 19.5C20.5 12.8 43.5 12.8 47.5 19.5C50 26 52.5 32.5 58 36.5C49.5 32 41 30.5 32 30.5S14.5 32 6 36.5z" fill="#B23A26" />
        <path d="M28.7 52.5V45.4a7 7 0 0 1 0-11.9v5.6l3.3 2 3.3-2v-5.6a7 7 0 0 1 0 11.9v7.1z" fill="#0C2D35" />
      </g>
    </svg>
  );
}

export function Header() {
  const path = usePathname();
  const s = useStore();
  if (path.startsWith("/admin")) return null; // admins have their own (components/admin/Frame.tsx)
  const work = s?.worker ? "/work" : "/join";
  const waiting = s?.jobs.filter((j) => j.status === "open" || j.status === "accepted").length ?? 0;
  const links = [
    { href: "/", name: "home", text: "হোম", on: path === "/" || path.startsWith("/find") || path.startsWith("/hire") },
    { href: "/me", name: "list", text: "আমার ডাকা কাজ", on: path === "/me" || path.startsWith("/job"), dot: waiting > 0 },
    { href: work, name: "work", text: s?.worker ? "আমার আয়" : "কাজ চাই", on: path === "/work" || path === "/join" },
  ];
  return (
    <>
      <a className="skip" href="#main">মূল অংশে যান</a>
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
