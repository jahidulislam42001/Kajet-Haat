"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { useStore } from "@/lib/store";
import { Icon } from "./Icons";

export function Logo() {
  return (
    <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true" fill="none" stroke="#221A57" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 28h40v28H12z" fill="#fff" />
      <path d="M8 10h48l4 16H4z" fill="#FFCB2E" />
      <path d="M4 26a9.300 9.300 0 0 0 18.700 0 9.300 9.300 0 0 0 18.600 0A9.300 9.300 0 0 0 60 26z" fill="#0B7F46" />
      <path d="M24 56V44a8 8 0 0 1 16 0v12" fill="#DB1A6B" />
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
      <div className="awning" aria-hidden="true" />
    </>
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
