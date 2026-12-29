"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useWords } from "@/lib/admin";
import { Sign } from "./Sign";

/** One line of a menu: a link, or something that happens. "line" is a line between them. */
export type Item = { text: string; icon: string; href: string } | { text: string; icon: string; onPick: () => unknown; danger?: boolean } | "line" | "" | false | null | undefined;

/** A button with a small menu under it, or over it when there is no room below. Arrow keys move, Escape closes. */
export function Menu({ label, items, className = "btn plain small icon", on, children = <Sign name="dots" /> }: { label: string; items: Item[]; className?: string; /** One of its pages is open now. */ on?: boolean; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null), press = useRef<HTMLButtonElement>(null);
  const all = () => [...(list.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
  useLayoutEffect(() => {
    if (!open || !list.current || !press.current) return;
    const m = list.current.getBoundingClientRect(), b = press.current.getBoundingClientRect();
    list.current.toggleAttribute("data-up", b.bottom + m.height + 12 > innerHeight && b.top - m.height > 72);
    list.current.toggleAttribute("data-right", b.right - m.width < 8); // no room on the left of a small phone
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const shut = () => { setOpen(false); press.current?.focus(); };
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) { e.stopPropagation(); shut(); return; }
    const step = { ArrowDown: 1, ArrowUp: -1, Home: 0, End: 0 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    if (!open) { setOpen(true); requestAnimationFrame(() => all()[0]?.focus()); return; }
    const lines = all(), at = lines.indexOf(document.activeElement as HTMLElement);
    lines[e.key === "Home" ? 0 : e.key === "End" ? lines.length - 1 : (at + step + lines.length) % lines.length]?.focus();
  };
  return (
    <div className="menu" ref={box} onKeyDown={keys} onBlur={(e) => { if (open && e.relatedTarget && !box.current?.contains(e.relatedTarget as Node)) setOpen(false); }}>
      <button type="button" ref={press} className={className} aria-label={label} aria-haspopup="menu" aria-expanded={open} data-on={on || undefined} onClick={() => setOpen(!open)}>{children}</button>
      {open && (
        <div className="menu-list" role="menu" aria-label={label} ref={list}>
          {items.map((x, i) => !x ? null : x === "line" ? <hr key={i} />
            : "href" in x ? <Link key={x.text} role="menuitem" href={x.href} onClick={() => setOpen(false)}><Sign name={x.icon} size={16} />{x.text}</Link>
            : <button key={x.text} type="button" role="menuitem" data-tone={x.danger ? "bad" : undefined} onClick={() => { shut(); void x.onPick(); }}><Sign name={x.icon} size={16} />{x.text}</button>)}
        </div>
      )}
    </div>
  );
}

// Short words in the corner after something was done ------------------------------------------

type Note = { id: number; text: string; bad: boolean };
let notes: Note[] = [], last = 0;
const none: Note[] = [], readers = new Set<() => void>();
const put = (next: Note[]) => { notes = next; readers.forEach((f) => f()); };
const drop = (id: number) => put(notes.filter((n) => n.id !== id));
export function say(text: string, bad = false) { const id = ++last; put([...notes.slice(-2), { id, text, bad }]); setTimeout(() => drop(id), bad ? 9000 : 5000); }
export function Notes() {
  const { t } = useWords();
  const now = useSyncExternalStore((f) => { readers.add(f); return () => { readers.delete(f); }; }, () => notes, () => none);
  return (
    <div className="heard" role="status">
      {now.map((n) => <p key={n.id} data-tone={n.bad ? "bad" : "good"}><Sign name={n.bad ? "ban" : "check"} /><span>{n.text}</span><button type="button" onClick={() => drop(n.id)} aria-label={t("Close", "বন্ধ করুন")}><Sign name="close" size={16} /></button></p>)}
    </div>
  );
}
